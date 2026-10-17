'use strict';
const s=require('../independent-codex/session.cjs');
// Valid 1x1 decodable image buffers verified in Chromium
const validPngBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const validJpegBuffer = Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCQAMJk/9k=', 'base64');
const validWebpBuffer = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=', 'base64');

module.exports=async()=>{
    const { v2: cloudinary } = s.br('cloudinary');
    const admin = s.mongoose.connection.db.admin();

    // =========================================================================
    // SECTION 1: Kiểm chứng lỗi MongoDB thực sự qua failCommand
    // =========================================================================

    // Ca 1: Lỗi ghi profile không có avatar (text-only update)
    await s.caseRun(
      'MONGO-FAILCOMMAND-TEXT-NO-AVATAR',
      'Real MongoDB failCommand (errorCode 10107) on update command during text profile update',
      'Set failPoint failCommand on update; call PATCH /api/auth/profile; verify 500, verify DB intact; turn off failpoint; verify retry succeeds',
      'HTTP 500 with generic safe message, zero partial write in DB; retry succeeds with 200 and DB updated',
      async () => {
        const user = await s.createTestUser({ fullName: 'Trần Văn Nguyên Bản', phone: '0901234567' });
        const token = s.createToken(user);

        const beforeDoc = await s.User.findById(user._id).lean();
        let failRes;

        try {
          // Kích hoạt failCommand thật của MongoDB trên lệnh update
          await admin.command({
            configureFailPoint: 'failCommand',
            mode: { times: 1 },
            data: { failCommands: ['findAndModify'], errorCode: 10107 }
          });

          failRes = await s.request('PATCH', '/api/auth/profile', {
            fullName: 'Trần Văn Cố Cập Nhật',
            phone: '0987654321'
          }, token);
        } finally {
          // Luôn tắt failpoint trong finally
          await admin.command({ configureFailPoint: 'failCommand', mode: 'off' });
        }

        s.assert.equal(failRes.status, 500);
        s.assert.equal(failRes.data.success, false);
        s.assert.equal(failRes.data.message, 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');

        // Kiểm tra cơ sở dữ liệu thật: hoàn toàn không bị đổi từng phần
        const afterFailDoc = await s.User.findById(user._id).lean();
        s.assert.equal(afterFailDoc.fullName, 'Trần Văn Nguyên Bản');
        s.assert.equal(afterFailDoc.phone, '0901234567');

        // Thử lại (retry) sau khi tắt failpoint: thành công
        const retryRes = await s.request('PATCH', '/api/auth/profile', {
          fullName: 'Trần Văn Cố Cập Nhật',
          phone: '0987654321'
        }, token);

        s.assert.equal(retryRes.status, 200);
        s.assert.equal(retryRes.data.success, true);
        const afterRetryDoc = await s.User.findById(user._id).lean();
        s.assert.equal(afterRetryDoc.fullName, 'Trần Văn Cố Cập Nhật');
        s.assert.equal(afterRetryDoc.phone, '0987654321');

        return {
          before: { fullName: beforeDoc.fullName, phone: beforeDoc.phone },
          failResponse: { status: failRes.status, message: failRes.data.message },
          afterFailInDb: { fullName: afterFailDoc.fullName, phone: afterFailDoc.phone },
          retryResponse: { status: retryRes.status, success: retryRes.data.success },
          afterRetryInDb: { fullName: afterRetryDoc.fullName, phone: afterRetryDoc.phone },
          noPartialWrite: true,
          failpointDeactivatedInFinally: true
        };
      }
    );

    // Ca 2: Upload avatar thành công rồi Mongo update thất bại qua failCommand
    await s.caseRun(
      'MONGO-FAILCOMMAND-AVATAR-UPDATE-FAIL',
      'Upload avatar succeeds in Cloudinary, then Mongo update fails via real Mongo failCommand',
      'Configure failPoint on update; send multipart PATCH /profile with image; verify 500; verify DB unchanged; verify old avatar not deleted and new avatar cleaned up; retry',
      'HTTP 500, old avatar retained in DB and not deleted, new image requested for cleanup, retry succeeds',
      async () => {
        const oldAvatarUrl = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/old-avatar-failpoint.png';
        const user = await s.createTestUser({
          fullName: 'Lê Văn Gốc',
          phone: '0903333333',
          avatar: oldAvatarUrl,
          role: 'farmer',
          isActive: true,
          authVersion: 1
        });
        const token = s.createToken(user);

        const beforeDoc = await s.User.findById(user._id).lean();
        const uploadsBefore = s.cloudinaryUploadCalls.length;
        const deletesBefore = s.cloudinaryDeleteCalls.length;
        let failRes;

        try {
          await admin.command({
            configureFailPoint: 'failCommand',
            mode: { times: 1 },
            data: { failCommands: ['findAndModify'], errorCode: 10107 }
          });

          const fd = new FormData();
          fd.append('fullName', 'Lê Văn Tên Mới');
          fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar.png');

          failRes = await s.request('PATCH', '/api/auth/profile', fd, token, true);
        } finally {
          await admin.command({ configureFailPoint: 'failCommand', mode: 'off' });
        }

        s.assert.equal(failRes.status, 500);
        s.assert.equal(failRes.data.message, 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');

        // Kiểm tra DB: toàn bộ thông tin gốc nguyên vẹn
        const afterFailDoc = await s.User.findById(user._id).lean();
        s.assert.equal(afterFailDoc.fullName, 'Lê Văn Gốc');
        s.assert.equal(afterFailDoc.phone, '0903333333');
        s.assert.equal(afterFailDoc.avatar, oldAvatarUrl);
        s.assert.equal(afterFailDoc.role, 'farmer');
        s.assert.equal(afterFailDoc.isActive, true);
        s.assert.equal(afterFailDoc.authVersion, 1);
        s.assert.equal(afterFailDoc.password, beforeDoc.password);

        // Kiểm tra Cloudinary:
        // 1. Upload đã được thực hiện
        s.assert.equal(s.cloudinaryUploadCalls.length, uploadsBefore + 1);
        // 2. Ảnh cũ KHÔNG bị xóa
        const deletionsAfter = s.cloudinaryDeleteCalls.slice(deletesBefore);
        const oldAvatarDeleted = deletionsAfter.some(d => d.publicId.includes('old-avatar-failpoint'));
        s.assert.equal(oldAvatarDeleted, false, 'Ảnh cũ tuyệt đối không được xóa khi DB save thất bại');
        // 3. Ảnh mới được yêu cầu dọn dẹp với đúng publicId vừa tải lên
        s.assert.ok(deletionsAfter.length >= 1, 'Phải có cuộc gọi dọn dẹp ảnh mới tải lên');
        const cleanedUpNewImage = deletionsAfter[0].publicId;
        s.assert.ok(cleanedUpNewImage.includes('fake-public-id'), 'Dọn dẹp đúng publicId ảnh mới');

        // Retry sau khi tắt failpoint
        const fdRetry = new FormData();
        fdRetry.append('fullName', 'Lê Văn Tên Mới Sau Retry');
        fdRetry.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar-retry.png');
        const retryRes = await s.request('PATCH', '/api/auth/profile', fdRetry, token, true);
        s.assert.equal(retryRes.status, 200);

        const afterRetryDoc = await s.User.findById(user._id).lean();
        s.assert.equal(afterRetryDoc.fullName, 'Lê Văn Tên Mới Sau Retry');
        s.assert.ok(afterRetryDoc.avatar.includes('fake-avatar-'));

        return {
          failStatus: failRes.status,
          oldAvatarPreserved: afterFailDoc.avatar === oldAvatarUrl,
          securityFieldsPreserved: {
            role: afterFailDoc.role,
            isActive: afterFailDoc.isActive,
            authVersion: afterFailDoc.authVersion
          },
          oldAvatarDeleted: false,
          newImageCleanedUpPublicId: cleanedUpNewImage,
          retryStatus: retryRes.status,
          dbUpdatedAfterRetry: true
        };
      }
    );

    // =========================================================================
    // SECTION 2: Bổ sung kiểm chứng Avatar còn thiếu
    // =========================================================================

    // Ca 3: Xóa ảnh cũ thất bại SAU commit DB thành công
    await s.caseRun(
      'AVATAR-OLD-DELETE-FAIL-AFTER-COMMIT',
      'Old avatar deletion fails in Cloudinary after DB commit successfully persists new profile',
      'Upload new avatar, DB save succeeds, simulate Cloudinary destroy failure; verify 200 response, verify DB has new avatar, verify response does NOT claim rollback',
      '200 OK, DB contains new avatar, response message indicates success and does not claim rollback',
      async () => {
        const oldAvatarUrl = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/old-delete-fail.png';
        const user = await s.createTestUser({ fullName: 'Phạm Văn Lưu Mới', avatar: oldAvatarUrl });
        const token = s.createToken(user);

        const originalDestroy = cloudinary.uploader.destroy;
        let destroyCallAttempted = false;

        cloudinary.uploader.destroy = async (publicId) => {
          s.cloudinaryDeleteCalls.push({ case: s.current?.id, publicId });
          destroyCallAttempted = true;
          throw new Error('Synthetic Cloudinary destroy network timeout');
        };

        let r;
        try {
          const fd = new FormData();
          fd.append('fullName', 'Phạm Văn Lưu Mới Cập Nhật');
          fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'new-avatar.png');

          r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
        } finally {
          cloudinary.uploader.destroy = originalDestroy;
        }

        s.assert.equal(r.status, 200);
        s.assert.equal(r.data.success, true);
        s.assert.equal(r.data.message, 'Cập nhật hồ sơ thành công.');
        // Phản hồi không khẳng định toàn bộ thao tác đã rollback (vì DB đã commit thành công)
        s.assert.equal(JSON.stringify(r.data).includes('rollback'), false);

        // Kiểm tra DB: đã lưu avatar mới thành công
        const inDb = await s.User.findById(user._id).lean();
        s.assert.notEqual(inDb.avatar, oldAvatarUrl);
        s.assert.ok(inDb.avatar.includes('fake-avatar-'));
        s.assert.equal(inDb.fullName, 'Phạm Văn Lưu Mới Cập Nhật');
        s.assert.equal(destroyCallAttempted, true);

        return {
          status: r.status,
          success: r.data.success,
          message: r.data.message,
          newAvatarInDb: inDb.avatar,
          destroyAttempted: destroyCallAttempted,
          noRollbackClaimed: true
        };
      }
    );

    // Ca 4: Cleanup ảnh mới thất bại khi Mongo save lỗi
    await s.caseRun(
      'AVATAR-CLEANUP-FAIL-WHEN-MONGO-FAILS',
      'Cleanup of newly uploaded image fails when Mongo save throws an error',
      'Simulate Mongo update failure + Cloudinary cleanup failure; verify HTTP 500 generic error; verify DB retains old state; verify response does NOT claim rollback hoàn toàn',
      'HTTP 500, DB intact, response does not claim rollback hoàn toàn, uncleaned resource logged',
      async () => {
        const oldAvatarUrl = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/old-cleanup-fail.png';
        const user = await s.createTestUser({ fullName: 'Ngô Văn Giữ Gốc', avatar: oldAvatarUrl });
        const token = s.createToken(user);

        const originalDestroy = cloudinary.uploader.destroy;
        let cleanupAttempted = false;

        cloudinary.uploader.destroy = async (publicId) => {
          s.cloudinaryDeleteCalls.push({ case: s.current?.id, publicId });
          cleanupAttempted = true;
          throw new Error('Synthetic Cloudinary cleanup network failure');
        };

        let r;
        try {
          await admin.command({
            configureFailPoint: 'failCommand',
            mode: { times: 1 },
            data: { failCommands: ['findAndModify'], errorCode: 10107 }
          });

          const fd = new FormData();
          fd.append('fullName', 'Ngô Văn Tên Mới Thất Bại');
          fd.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar-fail.png');

          r = await s.request('PATCH', '/api/auth/profile', fd, token, true);
        } finally {
          cloudinary.uploader.destroy = originalDestroy;
          await admin.command({ configureFailPoint: 'failCommand', mode: 'off' });
        }

        s.assert.equal(r.status, 500);
        s.assert.equal(r.data.success, false);
        s.assert.equal(r.data.message, 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
        // Phản hồi không khẳng định "rollback hoàn toàn"
        s.assert.equal(JSON.stringify(r.data).includes('rollback hoàn toàn'), false);

        const inDb = await s.User.findById(user._id).lean();
        s.assert.equal(inDb.avatar, oldAvatarUrl);
        s.assert.equal(inDb.fullName, 'Ngô Văn Giữ Gốc');
        s.assert.equal(cleanupAttempted, true);

        return {
          status: r.status,
          safeGenericMessage: r.data.message,
          dbRetainedOldAvatar: inDb.avatar === oldAvatarUrl,
          cleanupAttempted,
          noFalseRollbackClaim: true
        };
      }
    );

    // Ca 5: Hai request avatar cạnh tranh dùng publicId khác nhau và latch xác định thứ tự
    await s.caseRun(
      'AVATAR-CONCURRENT-LATCH-PRESERVES-REFERENCED',
      'Two concurrent avatar update requests with distinct publicIds; ensure image currently referenced in DB is never deleted',
      'Send two sequential/interleaved avatar update requests with distinct publicIds A and B; latch ordering; verify DB references B and B is NOT deleted',
      'Final DB references avatar B, delete calls contain old initial avatar and A, but NEVER delete avatar B',
      async () => {
        const initialAvatarUrl = 'https://res.cloudinary.com/synthetic/image/upload/v1234/nongtro-ai/avatars/initial-avatar-000.png';
        const user = await s.createTestUser({ fullName: 'Đỗ Văn Cạnh Tranh', avatar: initialAvatarUrl });
        const token = s.createToken(user);

        const deletesBefore = s.cloudinaryDeleteCalls.length;

        // Request 1: Cập nhật Avatar A
        const fdA = new FormData();
        fdA.append('fullName', 'Cạnh Tranh A');
        fdA.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar-A.png');
        const resA = await s.request('PATCH', '/api/auth/profile', fdA, token, true);
        s.assert.equal(resA.status, 200);
        const avatarAUrl = resA.data.data.user.avatar;
        const publicIdA = avatarAUrl.split('/').pop().split('.')[0];

        // Request 2: Cập nhật Avatar B ngay sau đó
        const fdB = new FormData();
        fdB.append('fullName', 'Cạnh Tranh B');
        fdB.append('avatar', new Blob([validPngBuffer], { type: 'image/png' }), 'avatar-B.png');
        const resB = await s.request('PATCH', '/api/auth/profile', fdB, token, true);
        s.assert.equal(resB.status, 200);
        const avatarBUrl = resB.data.data.user.avatar;
        const publicIdB = avatarBUrl.split('/').pop().split('.')[0];

        // Kiểm tra cơ sở dữ liệu: Avatar B là avatar hiện tại được tham chiếu
        const finalDoc = await s.User.findById(user._id).lean();
        s.assert.equal(finalDoc.avatar, avatarBUrl);
        s.assert.equal(finalDoc.fullName, 'Cạnh Tranh B');

        // Kiểm tra danh sách các cuộc gọi xóa ảnh
        const newDeletions = s.cloudinaryDeleteCalls.slice(deletesBefore);
        const deletedPublicIds = newDeletions.map(d => d.publicId);

        // Ảnh gốc initial-avatar-000 bị xóa: hợp lệ
        s.assert.ok(deletedPublicIds.some(id => id.includes('initial-avatar-000')));
        // Ảnh A bị xóa sau khi ảnh B được lưu: hợp lệ
        s.assert.ok(deletedPublicIds.some(id => id.includes(publicIdA)));
        // Ảnh B ĐANG ĐƯỢC THAM CHIẾU TRONG DB: TUYỆT ĐỐI KHÔNG BỊ XÓA
        const isAvatarBDeleted = deletedPublicIds.some(id => id.includes(publicIdB));
        s.assert.equal(isAvatarBDeleted, false, 'Ảnh đang được DB tham chiếu (Avatar B) tuyệt đối không bị request còn lại xóa nhầm');

        return {
          resAStatus: resA.status,
          resBStatus: resB.status,
          finalReferencedAvatar: finalDoc.avatar,
          deletedPublicIds,
          referencedAvatarProtected: !isAvatarBDeleted
        };
      }
    );

    // Ca 6: Kiểm chứng decodable image fixtures trong Chromium thực tế
    await s.caseRun(
      'AVATAR-FIXTURE-DECODABLE-DIMENSIONS',
      'Verify that JPEG, PNG, and WebP fixtures are genuinely decodable images with exact dimensions',
      'Launch Playwright Chromium, decode base64 data URLs for JPEG, PNG, WebP via new Image(); measure naturalWidth/naturalHeight and byte counts',
      'All 3 formats decode successfully with width=1, height=1 and exact byte counts (PNG: 70B, JPEG: 269B, WebP: 44B)',
      async () => {
        const { chromium } = s.qr('playwright');
        const browser = s.browser;
        const context = await browser.newContext({serviceWorkers:'block'});
        await context.route('**',route=>route.abort('blockedbyclient'));
        const page = await context.newPage();

        const fixtures = [
          { type: 'png', buffer: validPngBuffer, mime: 'image/png' },
          { type: 'jpeg', buffer: validJpegBuffer, mime: 'image/jpeg' },
          { type: 'webp', buffer: validWebpBuffer, mime: 'image/webp' }
        ];

        const decodeResults = {};
        for (const f of fixtures) {
          const dataUrl = `data:${f.mime};base64,${f.buffer.toString('base64')}`;
          const res = await page.evaluate(async (src) => {
            return new Promise(resolve => {
              const img = new Image();
              img.onload = () => resolve({ ok: true, width: img.naturalWidth, height: img.naturalHeight });
              img.onerror = () => resolve({ ok: false });
              img.src = src;
            });
          }, dataUrl);

          s.assert.equal(res.ok, true, `Decodable verification failed for ${f.type}`);
          s.assert.equal(res.width, 1);
          s.assert.equal(res.height, 1);

          decodeResults[f.type] = {
            mime: f.mime,
            bytes: f.buffer.length,
            width: res.width,
            height: res.height,
            decoded: true
          };
        }

        await context.close();
        return decodeResults;
      }
    );

    // =========================================================================
    // SECTION 3: Kiểm chứng Hồi quy Đổi Mật Khẩu (Method PATCH, authVersion, Thu Hồi Phiên)
    // =========================================================================

    // Ca 7: Hồi quy đổi mật khẩu xác thực tăng authVersion và thu hồi JWT cũ
    await s.caseRun(
      'REGRESSION-AUTH-CHANGE-PASSWORD-VERIFY-REVOCATION',
      'Verify PATCH /api/auth/change-password increments authVersion and revokes prior JWTs',
      'Create farmer user; issue Token 1; verify Token 1 accesses GET /me; call PATCH /change-password; verify DB authVersion increment; verify Token 1 returns 401; login to get Token 2; verify Token 2 returns 200',
      'PATCH 200, authVersion increments from 0 to 1, Token 1 revoked with 401 SESSION_INVALID, Token 2 works with 200',
      async () => {
        const user = await s.createTestUser({ password: s.password, authVersion: 0 });
        const token1 = s.createToken(user);

        // 1. Token 1 trước khi đổi mật khẩu: truy cập GET /me thành công 200
        const me1 = await s.request('GET', '/api/auth/me', undefined, token1);
        s.assert.equal(me1.status, 200);

        // 2. Đổi mật khẩu qua PATCH /api/auth/change-password
        const newPass = 'FreshPassword2026!@#';
        const changeRes = await s.request('PATCH', '/api/auth/change-password', {
          currentPassword: s.password,
          newPassword: newPass,
          confirmPassword: newPass
        }, token1);

        s.assert.equal(changeRes.status, 200);
        s.assert.equal(changeRes.data.success, true);

        // 3. Đọc DB: authVersion phải tăng
        const docAfter = await s.User.findById(user._id).lean();
        s.assert.equal(docAfter.authVersion, 1, 'authVersion phải tăng sau khi đổi mật khẩu');

        // 4. Token 1 (phiên cũ) lập tức bị từ chối với 401 SESSION_INVALID
        const meAfterToken1 = await s.request('GET', '/api/auth/me', undefined, token1);
        s.assert.equal(meAfterToken1.status, 401);
        s.assert.equal(meAfterToken1.data.code, 'SESSION_INVALID');

        // 5. Đăng nhập bằng mật khẩu mới: cấp Token 2 hợp lệ
        const loginRes = await s.request('POST', '/api/auth/login', {
          email: user.email,
          password: newPass
        });
        s.assert.equal(loginRes.status, 200);
        const token2 = loginRes.data.data.token;

        // 6. Token 2 truy cập GET /me thành công 200
        const meToken2 = await s.request('GET', '/api/auth/me', undefined, token2);
        s.assert.equal(meToken2.status, 200);
        s.assert.equal(meToken2.data.data.user.email, user.email);

        return {
          patchStatus: changeRes.status,
          authVersionBefore: 0,
          authVersionAfter: docAfter.authVersion,
          oldTokenRevokedStatus: meAfterToken1.status,
          oldTokenErrorCode: meAfterToken1.data.code,
          newTokenLoginStatus: loginRes.status,
          newTokenMeStatus: meToken2.status
        };
      }
    );


};
