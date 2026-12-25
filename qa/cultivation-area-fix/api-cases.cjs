'use strict';
// Ca API vòng SỬA Khu canh tác.
// Nhóm HOI-QUY-43: 32 ca API của vòng QA trước, giữ nguyên ID, expected theo hợp đồng đã chốt.
// Nhóm MOI-*: ca bổ sung cho thống kê, tọa độ, loại cây, ảnh.
const s = require('../independent-codex/session.cjs');

const PNG = () => new Blob([Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2DB40000000049454E44AE426082', 'hex')], { type: 'image/png' });
const base = (extra = {}) => ({ name: 'Khu QA', cropType: 'rice', areaSize: 1, areaUnit: 'ha', location: 'Ấp QA', currentStage: 'growing', ...extra });
const form = (fields, withImage = false) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, String(v));
  if (withImage) f.append('image', PNG(), 'qa.png');
  return f;
};
// The edit page sends back the version it loaded.
const versionOf = async id => (await s.CultivationArea.findById(id).lean()).__v;
const count = user => s.CultivationArea.countDocuments({ user: user._id });
const snap = async id => {
  const d = await s.CultivationArea.findById(id).lean();
  return JSON.stringify({ lat: d.latitude, lng: d.longitude, c: d.coordinates, img: d.image?.publicId ?? null, name: d.name, v: d.__v, u: d.updatedAt });
};
// Chèn trực tiếp (bỏ qua timestamps của Mongoose) để kiểm soát createdAt.
const insertRaw = (user, docs) => s.CultivationArea.collection.insertMany(docs.map((d, i) => {
  const createdAt = d.createdAt || new Date(Date.UTC(2026, 0, 1, 0, 0, i));
  const doc = {
    user: user._id, status: 'active', currentStage: 'growing', location: 'QA', areaUnit: 'ha',
    stageHistory: [], coordinates: { lat: null, lng: null }, latitude: null, longitude: null,
    note: '', __v: 0, ...d, createdAt, updatedAt: createdAt,
  };
  doc.areaSizeM2 = doc.areaUnit === 'ha' ? doc.areaSize * 10000 : doc.areaSize;
  return doc;
}));
const stats = token => s.request('GET', '/api/cultivation-areas/stats', undefined, token);

module.exports = async () => {
  const mk = async name => {
    const u = await s.createTestUser({ fullName: name, email: name.toLowerCase().replace(/\s+/g, '-') + '@codex-qa.invalid' });
    return { user: u, token: s.createToken(u) };
  };
  const A = await mk('Farmer One');
  const B = await mk('Farmer Two');
  const P = await mk('Farmer Pagination');
  const C = await mk('Farmer Coords');
  const E = await mk('Farmer Empty');
  const S = await mk('Farmer Stats');
  const H = 'HOI-QUY-43';

  // ═══════════════ HỒI QUY 32 CA API CŨ ═══════════════
  await s.caseRun('API-CROP-VIETNAMESE-PAYLOAD', H, 'API nhận nhãn tiếng Việt thay vì mã enum',
    'POST cropType="Sầu riêng"', 'Hợp đồng: backend vẫn kiểm tra enum → HTTP 400, không tạo bản ghi', async () => {
      const before = await count(A.user);
      const r = await s.request('POST', '/api/cultivation-areas', base({ cropType: 'Sầu riêng' }), A.token);
      s.assert.equal(r.status, 400);
      s.assert.equal(await count(A.user), before);
      return { status: r.status, message: r.data.message, created: false };
    });

  await s.caseRun('API-CROP-VALID-ENGLISH-ENUM', H, 'Gửi mã durian', 'POST cropType=durian, 1.5 ha',
    'HTTP 201, cropType=durian, areaSizeM2=15000', async () => {
      const r = await s.request('POST', '/api/cultivation-areas', base({ cropType: 'durian', areaSize: 1.5 }), A.token);
      s.assert.equal(r.status, 201);
      s.assert.equal(r.data.data.cropType, 'durian');
      s.assert.equal(r.data.data.areaSizeM2, 15000);
      return { id: r.data.data.id, areaSizeM2: r.data.data.areaSizeM2 };
    });

  await s.caseRun('API-PAGINATION-51-LIMIT200', H, 'Tài khoản 51 khu, gọi ?limit=200',
    'Chèn 51 khu, GET ?limit=200', 'Hợp đồng giữ nguyên: danh sách tối đa 50, totalItems=51, limit=50', async () => {
      await insertRaw(P.user, Array.from({ length: 51 }, (_, i) => ({ name: 'Khu phân trang ' + i, cropType: 'rice', areaSize: 1 })));
      const r = await s.request('GET', '/api/cultivation-areas?limit=200', undefined, P.token);
      s.assert.equal(r.status, 200);
      s.assert.equal(r.data.data.items.length, 50);
      s.assert.equal(r.data.data.pagination.totalItems, 51);
      s.assert.equal(r.data.data.pagination.limit, 50);
      return { returned: 50, totalItems: 51 };
    });

  await s.caseRun('API-AREA-UNIT-M2-HA-CALC', H, '1 ha và 1.000 m²', 'POST 2 khu, đọc areaSizeM2',
    'areaSizeM2 = 10000 và 1000', async () => {
      const r1 = await s.request('POST', '/api/cultivation-areas', base({ areaSize: 1, areaUnit: 'ha' }), B.token);
      const r2 = await s.request('POST', '/api/cultivation-areas', base({ cropType: 'vegetable', areaSize: 1000, areaUnit: 'm2' }), B.token);
      s.assert.equal(r1.data.data.areaSizeM2, 10000);
      s.assert.equal(r2.data.data.areaSizeM2, 1000);
      return { m2: [10000, 1000] };
    });

  let aAreaId;
  await s.caseRun('API-OWNERSHIP-CREATE-BASE', H, 'User A tạo khu', 'POST bởi A', 'HTTP 201', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', base({ name: 'Khu riêng của User 1', cropType: 'corn', areaSize: 2 }), A.token);
    s.assert.equal(r.status, 201);
    aAreaId = r.data.data.id;
    return { id: aAreaId };
  });
  await s.caseRun('API-OWNERSHIP-GET-OTHER', H, 'B xem khu của A', 'GET /:id bởi B', 'HTTP 404', async () => {
    const r = await s.request('GET', '/api/cultivation-areas/' + aAreaId, undefined, B.token);
    s.assert.equal(r.status, 404);
    return { status: r.status };
  });
  await s.caseRun('API-OWNERSHIP-PUT-OTHER', H, 'B sửa khu của A', 'PUT /:id bởi B', 'HTTP 404, DB không đổi', async () => {
    const before = await snap(aAreaId);
    const r = await s.request('PUT', '/api/cultivation-areas/' + aAreaId, { name: 'Bị sửa', latitude: 10, longitude: 106, version: await versionOf(aAreaId) }, B.token);
    s.assert.equal(r.status, 404);
    s.assert.equal(await snap(aAreaId), before);
    return { status: r.status, unchanged: true };
  });
  await s.caseRun('API-OWNERSHIP-ARCHIVE-OTHER', H, 'B lưu trữ khu của A', 'PATCH archive bởi B', 'HTTP 404, vẫn active', async () => {
    const r = await s.request('PATCH', '/api/cultivation-areas/' + aAreaId + '/archive', undefined, B.token);
    s.assert.equal(r.status, 404);
    s.assert.equal((await s.CultivationArea.findById(aAreaId)).status, 'active');
    return { status: r.status };
  });
  await s.caseRun('API-OWNERSHIP-LIST-ISOLATION', H, 'B lấy danh sách', 'GET / bởi B', 'Không có khu của A', async () => {
    const r = await s.request('GET', '/api/cultivation-areas', undefined, B.token);
    s.assert.ok(r.data.data.items.every(i => String(i.user) === String(B.user._id)));
    return { count: r.data.data.items.length };
  });

  let crudId;
  await s.caseRun('API-CRUD-CREATE-FULL', H, 'Tạo khu đủ trường', 'POST đầy đủ (có tọa độ)', 'HTTP 201, active, tọa độ đồng bộ 2 dạng', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', base({
      name: 'Rẫy mì mẫu Tân Biên', cropType: 'cassava', areaSize: 3.2, plantCount: 30000, latitude: 11.58, longitude: 105.95,
      currentStage: 'planning', startDate: '2026-03-01', expectedHarvestDate: '2026-12-01', waterSource: 'well', farmingMethod: 'traditional', note: 'Đất cát pha',
    }), B.token);
    s.assert.equal(r.status, 201);
    s.assert.equal(r.data.data.latitude, 11.58);
    s.assert.deepEqual(r.data.data.coordinates, { lat: 11.58, lng: 105.95 });
    crudId = r.data.data.id;
    return { id: crudId };
  });
  await s.caseRun('API-CRUD-GET-DETAIL', H, 'Xem chi tiết', 'GET /:id', 'HTTP 200, id thay _id, có version', async () => {
    const r = await s.request('GET', '/api/cultivation-areas/' + crudId, undefined, B.token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.id, crudId);
    s.assert.equal(r.data.data._id, undefined);
    s.assert.equal(typeof r.data.data.version, 'number');
    return { ok: true };
  });
  await s.caseRun('API-CRUD-UPDATE-FIELDS', H, 'Sửa tên/số cây/ghi chú', 'PUT /:id', 'HTTP 200, cập nhật đúng; tọa độ giữ nguyên', async () => {
    const r = await s.request('PUT', '/api/cultivation-areas/' + crudId, { name: 'Rẫy mì - đã cập nhật', plantCount: 32000, note: 'Bón lót', version: await versionOf(crudId) }, B.token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.plantCount, 32000);
    s.assert.deepEqual(r.data.data.coordinates, { lat: 11.58, lng: 105.95 });
    return { ok: true };
  });
  await s.caseRun('API-CRUD-ARCHIVE-SOFT-DELETE', H, 'Lưu trữ', 'PATCH archive', 'status=archived, có archivedAt', async () => {
    const r = await s.request('PATCH', '/api/cultivation-areas/' + crudId + '/archive', undefined, B.token);
    s.assert.equal(r.data.data.status, 'archived');
    s.assert.ok(r.data.data.archivedAt);
    return { ok: true };
  });
  await s.caseRun('API-CRUD-ARCHIVE-EXCLUDED-FROM-DEFAULT-LIST', H, 'Danh sách mặc định', 'GET /', 'Không chứa khu archived', async () => {
    const r = await s.request('GET', '/api/cultivation-areas', undefined, B.token);
    s.assert.ok(!r.data.data.items.some(i => i.id === crudId));
    return { excluded: true };
  });
  await s.caseRun('API-CRUD-ARCHIVE-FILTERABLE', H, 'Lọc archived', 'GET ?status=archived', 'Có khu archived', async () => {
    const r = await s.request('GET', '/api/cultivation-areas?status=archived', undefined, B.token);
    s.assert.ok(r.data.data.items.some(i => i.id === crudId));
    return { found: true };
  });

  let stageId;
  await s.caseRun('API-STAGE-HISTORY-TRANSITION', H, 'Đổi giai đoạn kèm ghi chú', 'PUT currentStage=growing, stageNote',
    'stageHistory +1 với stage/note/updatedBy', async () => {
      const c = await s.request('POST', '/api/cultivation-areas', base({ cropType: 'pepper', currentStage: 'seedling' }), B.token);
      stageId = c.data.data.id;
      const r = await s.request('PUT', '/api/cultivation-areas/' + stageId, { currentStage: 'growing', stageNote: 'Bén rễ', version: c.data.data.version }, B.token);
      s.assert.equal(r.status, 200);
      s.assert.equal(r.data.data.stageHistory.length, 1);
      s.assert.equal(r.data.data.stageHistory[0].note, 'Bén rễ');
      s.assert.equal(String(r.data.data.stageHistory[0].updatedBy), String(B.user._id));
      return { history: 1 };
    });
  await s.caseRun('API-STAGE-HISTORY-NO-OP-ON-SAME-STAGE', H, 'Giữ giai đoạn', 'PUT currentStage giống cũ', 'stageHistory không tăng', async () => {
    const r = await s.request('PUT', '/api/cultivation-areas/' + stageId, { currentStage: 'growing', note: 'x', version: await versionOf(stageId) }, B.token);
    s.assert.equal(r.data.data.stageHistory.length, 1);
    return { history: 1 };
  });

  await s.caseRun('API-VAL-REQUIRED-FIELDS-MISSING', H, 'Body rỗng', 'POST {}', 'HTTP 400', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', {}, B.token);
    s.assert.equal(r.status, 400);
    return { message: r.data.message };
  });
  await s.caseRun('API-VAL-AREASIZE-ZERO-OR-NEGATIVE', H, 'Diện tích 0 và -1', 'POST areaSize=0 / -1',
    'Cả hai HTTP 400 (thông điệp cho 0 không thuộc phạm vi sửa vòng này)', async () => {
      const r0 = await s.request('POST', '/api/cultivation-areas', base({ areaSize: 0 }), B.token);
      const rn = await s.request('POST', '/api/cultivation-areas', base({ areaSize: -1 }), B.token);
      s.assert.equal(r0.status, 400);
      s.assert.equal(rn.status, 400);
      return { zero: r0.data.message, negative: rn.data.message };
    });
  await s.caseRun('API-VAL-COORDINATES-LAT-WITHOUT-LNG', H, 'Chỉ gửi latitude', 'POST latitude=10.5, không longitude',
    'HTTP 400, không tạo bản ghi (không âm thầm bỏ tọa độ)', async () => {
      const before = await count(B.user);
      const r = await s.request('POST', '/api/cultivation-areas', base({ latitude: 10.5 }), B.token);
      const after = await count(B.user);
      s.observe({ status: r.status, message: r.data.message, created: after - before, saved: r.data.data?.coordinates });
      s.assert.equal(r.status, 400);
      s.assert.equal(after, before);
      return { status: r.status, message: r.data.message, created: 0 };
    });
  await s.caseRun('API-VAL-COORDINATES-OUT-OF-BOUNDS', H, 'Vĩ độ 95', 'POST latitude=95, longitude=105', 'HTTP 400, không tạo', async () => {
    const before = await count(B.user);
    const r = await s.request('POST', '/api/cultivation-areas', base({ latitude: 95, longitude: 105 }), B.token);
    s.assert.equal(r.status, 400);
    s.assert.equal(await count(B.user), before);
    return { message: r.data.message };
  });
  await s.caseRun('API-VAL-DATE-RANGE-INVALID', H, 'Năm 1960', 'POST startDate=1960-01-01', 'HTTP 400 nêu 1970', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', base({ startDate: '1960-01-01' }), B.token);
    s.assert.equal(r.status, 400);
    s.assert.ok(r.data.message.includes('1970'));
    return { message: r.data.message };
  });
  await s.caseRun('API-VAL-DATE-HARVEST-BEFORE-START', H, 'Thu hoạch trước bắt đầu', 'POST start 06-01, harvest 05-01', 'HTTP 400', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', base({ startDate: '2026-06-01', expectedHarvestDate: '2026-05-01' }), B.token);
    s.assert.equal(r.status, 400);
    return { message: r.data.message };
  });
  await s.caseRun('API-VAL-INVALID-OBJECT-ID', H, 'ID sai', 'GET /not-a-valid-object-id', 'HTTP 400', async () => {
    const r = await s.request('GET', '/api/cultivation-areas/not-a-valid-object-id', undefined, B.token);
    s.assert.equal(r.status, 400);
    return { message: r.data.message };
  });

  await s.caseRun('API-IMAGE-UPLOAD-SUCCESS', H, 'Tạo kèm ảnh PNG', 'POST multipart có ảnh', 'HTTP 201, có publicId', async () => {
    const r = await s.request('POST', '/api/cultivation-areas', form(base({ cropType: 'coffee' }), true), B.token, true);
    s.assert.equal(r.status, 201);
    s.assert.ok(r.data.data.image.publicId);
    return { publicId: r.data.data.image.publicId };
  });
  await s.caseRun('API-IMAGE-DB-ERROR-ROLLBACK', H, 'Ảnh upload xong, Mongoose validation lỗi', 'POST ảnh + tên > 100 ký tự',
    'HTTP 400, gọi destroy 1 lần', async () => {
      const d0 = s.cloudinaryDeleteCalls.length;
      const r = await s.request('POST', '/api/cultivation-areas', form(base({ name: 'X'.repeat(120) }), true), B.token, true);
      s.assert.equal(r.status, 400);
      s.assert.equal(s.cloudinaryDeleteCalls.length - d0, 1);
      return { destroyed: 1 };
    });
  await s.caseRun('API-IMAGE-FAILCOMMAND-ROLLBACK', H, 'Ảnh upload xong, Mongo insert lỗi (failCommand)', 'failCommand insert + POST ảnh',
    'HTTP 500, destroy 1 lần, không tạo bản ghi', async () => {
      const d0 = s.cloudinaryDeleteCalls.length, before = await count(B.user);
      await s.enableFailCommand('insert');
      const r = await s.request('POST', '/api/cultivation-areas', form(base({ name: 'Khu failCommand' }), true), B.token, true);
      await s.disableFailCommand();
      s.assert.equal(r.status, 500);
      s.assert.equal(s.cloudinaryDeleteCalls.length - d0, 1);
      s.assert.equal(await count(B.user), before);
      return { status: 500, destroyed: 1 };
    });
  await s.caseRun('API-IMAGE-NON-IMAGE-REJECT', H, 'Tệp .txt', 'POST text/plain', 'HTTP 400', async () => {
    const f = form(base());
    f.append('image', new Blob(['abc'], { type: 'text/plain' }), 'a.txt');
    const r = await s.request('POST', '/api/cultivation-areas', f, B.token, true);
    s.assert.equal(r.status, 400);
    return { message: r.data.message };
  });
  await s.caseRun('API-IMAGE-OVERSIZE-REJECT', H, 'Ảnh 6MB', 'POST 6MB', 'HTTP 400', async () => {
    const f = form(base());
    f.append('image', new Blob([Buffer.alloc(6 * 1024 * 1024)], { type: 'image/jpeg' }), 'big.jpg');
    const r = await s.request('POST', '/api/cultivation-areas', f, B.token, true);
    s.assert.equal(r.status, 400);
    return { message: r.data.message };
  });
  await s.caseRun('API-FILTER-CROPTYPE', H, 'Lọc rice', 'GET ?cropType=rice (user P)', 'Chỉ rice', async () => {
    const r = await s.request('GET', '/api/cultivation-areas?cropType=rice', undefined, P.token);
    s.assert.ok(r.data.data.items.length > 0 && r.data.data.items.every(i => i.cropType === 'rice'));
    return { count: r.data.data.items.length };
  });
  await s.caseRun('API-SEARCH-KEYWORD', H, 'Tìm "Tân Biên"', 'GET ?search=Tân Biên (user B, gồm archived? không)', 'Khớp tên/địa điểm', async () => {
    await s.request('POST', '/api/cultivation-areas', base({ name: 'Ruộng Tân Biên 2' }), B.token);
    const r = await s.request('GET', '/api/cultivation-areas?search=' + encodeURIComponent('Tân Biên'), undefined, B.token);
    s.assert.ok(r.data.data.items.length > 0 && r.data.data.items.every(i => (i.name + i.location).includes('Tân Biên')));
    return { count: r.data.data.items.length };
  });
  await s.caseRun('API-SORT-AREA-DESC', H, 'Sắp xếp diện tích giảm', 'GET ?sort=area_desc (user B)', 'areaSizeM2 giảm dần', async () => {
    const r = await s.request('GET', '/api/cultivation-areas?sort=area_desc', undefined, B.token);
    const items = r.data.data.items;
    s.assert.ok(items.length > 1);
    for (let i = 0; i < items.length - 1; i++) s.assert.ok(items[i].areaSizeM2 >= items[i + 1].areaSizeM2);
    return { count: items.length };
  });

  // ═══════════════ MỚI: LOẠI CÂY ═══════════════
  await s.caseRun('API-CROP-ALL-ENUM-CODES', 'MOI-LOAI-CAY', 'Mọi mã enum hợp lệ', 'POST lần lượt 9 mã', 'Đều HTTP 201', async () => {
    const codes = ['durian', 'rice', 'cassava', 'corn', 'vegetable', 'fruit', 'coffee', 'pepper', 'other'];
    const out = {};
    for (const c of codes) out[c] = (await s.request('POST', '/api/cultivation-areas', base({ cropType: c, name: 'Enum ' + c }), E.token)).status;
    s.assert.ok(Object.values(out).every(v => v === 201), JSON.stringify(out));
    await s.CultivationArea.deleteMany({ user: E.user._id });
    return out;
  });

  // ═══════════════ MỚI: THỐNG KÊ ═══════════════
  const G = 'MOI-THONG-KE';
  await s.caseRun('API-STATS-REQUIRES-AUTH', G, 'Không token', 'GET /stats không Authorization', 'HTTP 401', async () => {
    const r = await s.request('GET', '/api/cultivation-areas/stats');
    s.assert.equal(r.status, 401);
    return { status: r.status };
  });
  await s.caseRun('API-STATS-ROUTE-NOT-SHADOWED', G, '/stats không bị /:id nuốt', 'GET /stats có token', 'HTTP 200 (không phải 400 "ID không hợp lệ")', async () => {
    const r = await stats(E.token);
    s.observe({ status: r.status, message: r.data.message });
    s.assert.equal(r.status, 200);
    return { status: r.status };
  });
  await s.caseRun('API-STATS-EMPTY-ACCOUNT', G, 'Tài khoản rỗng', 'GET /stats (user E)', 'totalAreas=0, totalAreaM2=0, totalAreaHa=0, uniqueCropTypes=0', async () => {
    const r = await stats(E.token);
    s.assert.equal(r.status, 200);
    const d = r.data.data;
    s.assert.deepEqual([d.totalAreas, d.totalAreaM2, d.totalAreaHa, d.uniqueCropTypes], [0, 0, 0, 0]);
    return d;
  });
  await s.caseRun('API-STATS-51-AREAS-FULL', G, '51 khu; bắp 5 ha là khu CŨ NHẤT nên nằm ngoài 50 bản ghi đầu',
    'Chèn 50 lúa 1 ha (mới) + 1 bắp 5 ha (cũ nhất); GET ?limit=200 và /stats',
    'Danh sách không chứa bắp; /stats = 51 khu, 550000 m², 55 ha, 2 loại', async () => {
      await insertRaw(S.user, [
        { name: 'Bắp cũ nhất', cropType: 'corn', areaSize: 5, createdAt: new Date(Date.UTC(2025, 0, 1)) },
        ...Array.from({ length: 50 }, (_, i) => ({ name: 'Lúa ' + i, cropType: 'rice', areaSize: 1, createdAt: new Date(Date.UTC(2026, 1, 1, 0, 0, i)) })),
      ]);
      const list = await s.request('GET', '/api/cultivation-areas?limit=200', undefined, S.token);
      const cornInList = list.data.data.items.some(i => i.cropType === 'corn');
      const r = await stats(S.token);
      s.observe({ listCount: list.data.data.items.length, cornInList, stats: r.data.data ?? r.data });
      s.assert.equal(cornInList, false, 'Điều kiện ca: bắp phải nằm ngoài 50 bản ghi đầu');
      s.assert.equal(r.status, 200);
      const d = r.data.data;
      s.assert.equal(d.totalAreas, 51);
      s.assert.equal(d.totalAreaM2, 550000);
      s.assert.equal(d.totalAreaHa, 55);
      s.assert.equal(d.uniqueCropTypes, 2);
      return { listCount: 50, cornInList, stats: d };
    });
  await s.caseRun('API-STATS-MIXED-UNITS', G, '1 ha + 1.000 m²', 'User B2 tạo 2 khu, GET /stats', 'totalAreaM2=11000, totalAreaHa=1.1', async () => {
    const X = await mk('Farmer Units');
    await s.request('POST', '/api/cultivation-areas', base({ areaSize: 1, areaUnit: 'ha' }), X.token);
    await s.request('POST', '/api/cultivation-areas', base({ cropType: 'vegetable', areaSize: 1000, areaUnit: 'm2' }), X.token);
    const r = await stats(X.token);
    s.assert.equal(r.status, 200);
    s.assert.equal(r.data.data.totalAreaM2, 11000);
    s.assert.equal(r.data.data.totalAreaHa, 1.1);
    return r.data.data;
  });
  await s.caseRun('API-STATS-OWNER-ISOLATION-ARCHIVED', G, 'Hai tài khoản; có paused và archived',
    'X: 2 active (1ha rice, 2ha corn) + 1 paused (3ha durian) + 1 archived (10ha coffee); Y: 1 khu 7ha',
    'X: 3 khu, 6 ha, 3 loại (không tính archived); Y: 1 khu, 7 ha, 1 loại', async () => {
      const X = await mk('Farmer Iso X'), Y = await mk('Farmer Iso Y');
      await insertRaw(X.user, [
        { cropType: 'rice', areaSize: 1, name: 'a' }, { cropType: 'corn', areaSize: 2, name: 'b' },
        { cropType: 'durian', areaSize: 3, name: 'c', status: 'paused' },
        { cropType: 'coffee', areaSize: 10, name: 'd', status: 'archived', archivedAt: new Date() },
      ]);
      await insertRaw(Y.user, [{ cropType: 'pepper', areaSize: 7, name: 'y' }]);
      const rx = (await stats(X.token)).data.data, ry = (await stats(Y.token)).data.data;
      s.observe({ X: rx, Y: ry });
      s.assert.deepEqual([rx.totalAreas, rx.totalAreaHa, rx.uniqueCropTypes], [3, 6, 3]);
      s.assert.deepEqual([ry.totalAreas, ry.totalAreaHa, ry.uniqueCropTypes], [1, 7, 1]);
      return { X: rx, Y: ry };
    });
  await s.caseRun('API-STATS-AFTER-ARCHIVE', G, 'Lưu trữ cập nhật thống kê', 'Tạo 2 khu, archive lần lượt, đọc /stats sau mỗi lần',
    '2 → 1 → 0 khu; sau cùng 0 ha, 0 loại', async () => {
      const X = await mk('Farmer Archive');
      const k1 = (await s.request('POST', '/api/cultivation-areas', base({ areaSize: 2 }), X.token)).data.data.id;
      const k2 = (await s.request('POST', '/api/cultivation-areas', base({ cropType: 'corn', areaSize: 3 }), X.token)).data.data.id;
      const seq = [(await stats(X.token)).data.data];
      await s.request('PATCH', '/api/cultivation-areas/' + k1 + '/archive', undefined, X.token);
      seq.push((await stats(X.token)).data.data);
      await s.request('PATCH', '/api/cultivation-areas/' + k2 + '/archive', undefined, X.token);
      seq.push((await stats(X.token)).data.data);
      s.observe({ seq });
      s.assert.deepEqual(seq.map(d => d.totalAreas), [2, 1, 0]);
      s.assert.deepEqual([seq[2].totalAreaHa, seq[2].uniqueCropTypes], [0, 0]);
      return { seq };
    });

  // ═══════════════ MỚI: TỌA ĐỘ — TẠO ═══════════════
  const T = 'MOI-TOA-DO';
  const createCoords = async (extra, raw) => {
    const before = await count(C.user), up0 = s.cloudinaryUploadCalls.length;
    const r = raw
      ? await s.request('POST', '/api/cultivation-areas', raw, C.token, true)
      : await s.request('POST', '/api/cultivation-areas', base(extra), C.token);
    return { r, created: (await count(C.user)) - before, uploads: s.cloudinaryUploadCalls.length - up0 };
  };
  await s.caseRun('API-COORD-CREATE-NONE', T, 'Không gửi tọa độ', 'POST không có latitude/longitude/coordinates', 'HTTP 201, cả hai dạng là null', async () => {
    const { r } = await createCoords({});
    s.assert.equal(r.status, 201);
    s.assert.deepEqual([r.data.data.latitude, r.data.data.longitude, r.data.data.coordinates], [null, null, { lat: null, lng: null }]);
    return { ok: true };
  });
  await s.caseRun('API-COORD-CREATE-EMPTY-STRINGS', T, 'Gửi chuỗi rỗng cả hai (form trống)', 'POST latitude="", longitude=""', 'HTTP 201, null', async () => {
    const { r } = await createCoords({ latitude: '', longitude: '' });
    s.assert.equal(r.status, 201);
    s.assert.equal(r.data.data.latitude, null);
    return { ok: true };
  });
  await s.caseRun('API-COORD-CREATE-LNG-ONLY', T, 'Chỉ gửi longitude', 'POST longitude=106.7', 'HTTP 400, không tạo', async () => {
    const { r, created } = await createCoords({ longitude: 106.7 });
    s.observe({ status: r.status, created, message: r.data.message });
    s.assert.equal(r.status, 400);
    s.assert.equal(created, 0);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-CREATE-ZERO-PAIR', T, 'Tọa độ 0,0', 'POST latitude=0, longitude=0', 'HTTP 201, lưu 0 ở cả hai dạng (không coi 0 là rỗng)', async () => {
    const { r } = await createCoords({ latitude: 0, longitude: 0 });
    s.observe({ status: r.status, data: r.data.data && { lat: r.data.data.latitude, lng: r.data.data.longitude, c: r.data.data.coordinates } });
    s.assert.equal(r.status, 201);
    s.assert.deepEqual([r.data.data.latitude, r.data.data.longitude, r.data.data.coordinates], [0, 0, { lat: 0, lng: 0 }]);
    return { ok: true };
  });
  await s.caseRun('API-COORD-CREATE-JSON-STRING', T, 'coordinates dạng chuỗi JSON (multipart)', 'POST multipart coordinates=\'{"lat":10.5,"lng":106.7}\'',
    'HTTP 201, latitude/longitude đồng bộ', async () => {
      const { r } = await createCoords(null, form(base({ coordinates: JSON.stringify({ lat: 10.5, lng: 106.7 }) })));
      s.assert.equal(r.status, 201);
      s.assert.deepEqual([r.data.data.latitude, r.data.data.longitude, r.data.data.coordinates], [10.5, 106.7, { lat: 10.5, lng: 106.7 }]);
      return { ok: true };
    });
  await s.caseRun('API-COORD-CREATE-JSON-PARTIAL', T, 'coordinates thiếu lng', 'POST coordinates={lat:10.5}', 'HTTP 400, không tạo', async () => {
    const { r, created } = await createCoords({ coordinates: { lat: 10.5 } });
    s.observe({ status: r.status, created, message: r.data.message });
    s.assert.equal(r.status, 400);
    s.assert.equal(created, 0);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-CREATE-MALFORMED-JSON', T, 'coordinates JSON hỏng', 'POST multipart coordinates="{bad"', 'HTTP 400, không tạo', async () => {
    const { r, created } = await createCoords(null, form(base({ coordinates: '{bad' })));
    s.assert.equal(r.status, 400);
    s.assert.equal(created, 0);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-CREATE-INVALID-TYPE-NO-UPLOAD', T, 'Vĩ độ không phải số, kèm ảnh', 'POST multipart latitude=abc, longitude=106 + ảnh',
    'HTTP 400 TRƯỚC upload: 0 lần gọi upload, không tạo', async () => {
      const { r, created, uploads } = await createCoords(null, form(base({ latitude: 'abc', longitude: 106 }), true));
      s.observe({ status: r.status, created, uploads, message: r.data.message });
      s.assert.equal(r.status, 400);
      s.assert.equal(created, 0);
      s.assert.equal(uploads, 0);
      return { message: r.data.message, uploads };
    });
  await s.caseRun('API-COORD-CREATE-OUT-OF-RANGE-NO-UPLOAD', T, 'Vĩ độ 95 kèm ảnh', 'POST multipart latitude=95, longitude=106 + ảnh',
    'HTTP 400 trước upload, 0 upload, không tạo', async () => {
      const { r, created, uploads } = await createCoords(null, form(base({ latitude: 95, longitude: 106 }), true));
      s.observe({ status: r.status, created, uploads, message: r.data.message });
      s.assert.equal(r.status, 400);
      s.assert.equal(created, 0);
      s.assert.equal(uploads, 0);
      return { message: r.data.message, uploads };
    });

  // ═══════════════ MỚI: TỌA ĐỘ — SỬA ═══════════════
  const cid = (await s.request('POST', '/api/cultivation-areas', base({ name: 'Khu sửa tọa độ', latitude: 10.1, longitude: 106.1 }), C.token)).data.data.id;
  const put = async (body, raw) => {
    const version = await versionOf(cid);
    if (raw) body.append('version', String(version));
    return s.request('PUT', '/api/cultivation-areas/' + cid, raw ? body : { ...body, version }, C.token, raw);
  };
  const dbPair = async () => { const d = await s.CultivationArea.findById(cid).lean(); return [d.latitude, d.longitude, d.coordinates]; };

  await s.caseRun('API-COORD-UPDATE-OMITTED-KEEPS', T, 'PUT không có trường tọa độ', 'PUT {name}', 'HTTP 200, tọa độ giữ nguyên 10.1/106.1', async () => {
    const r = await put({ name: 'Khu sửa tọa độ 2' });
    s.assert.equal(r.status, 200);
    s.assert.deepEqual(await dbPair(), [10.1, 106.1, { lat: 10.1, lng: 106.1 }]);
    return { kept: true };
  });
  await s.caseRun('API-COORD-UPDATE-ONE-SIDE-WITH-EXISTING-PAIR', T, 'Chỉ đổi vĩ độ khi đã có cặp', 'PUT {latitude: 11.2}',
    'HTTP 200; cặp sau cập nhật = (11.2, 106.1) hợp lệ', async () => {
      const r = await put({ latitude: 11.2 });
      s.observe({ status: r.status, message: r.data.message, db: await dbPair() });
      s.assert.equal(r.status, 200);
      s.assert.deepEqual(await dbPair(), [11.2, 106.1, { lat: 11.2, lng: 106.1 }]);
      return { pair: [11.2, 106.1] };
    });
  await s.caseRun('API-COORD-UPDATE-CLEAR-ONE-REJECTED', T, 'Xóa một bên', 'PUT {longitude: ""}', 'HTTP 400, DB không đổi', async () => {
    const before = await snap(cid);
    const r = await put({ longitude: '' });
    s.observe({ status: r.status, message: r.data.message, unchanged: (await snap(cid)) === before });
    s.assert.equal(r.status, 400);
    s.assert.equal(await snap(cid), before);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-UPDATE-OUT-OF-RANGE', T, 'Vĩ độ -91', 'PUT {latitude:-91, longitude:0}', 'HTTP 400, DB không đổi', async () => {
    const before = await snap(cid);
    const r = await put({ latitude: -91, longitude: 0 });
    s.assert.equal(r.status, 400);
    s.assert.equal(await snap(cid), before);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-UPDATE-INVALID-NO-UPLOAD', T, 'Vĩ độ sai kiểu kèm ảnh', 'PUT multipart latitude=abc, longitude=106 + ảnh',
    'HTTP 400 trước upload; 0 upload; DB không đổi', async () => {
      const before = await snap(cid), up0 = s.cloudinaryUploadCalls.length;
      const r = await put(form({ latitude: 'abc', longitude: 106 }, true), true);
      const uploads = s.cloudinaryUploadCalls.length - up0;
      s.observe({ status: r.status, uploads, message: r.data.message });
      s.assert.equal(r.status, 400);
      s.assert.equal(uploads, 0);
      s.assert.equal(await snap(cid), before);
      return { uploads };
    });
  await s.caseRun('API-COORD-UPDATE-CLEAR-BOTH', T, 'Xóa rõ ràng cả cặp', 'PUT {latitude:"", longitude:""}', 'HTTP 200, cả hai dạng null', async () => {
    const r = await put({ latitude: '', longitude: '' });
    s.assert.equal(r.status, 200);
    s.assert.deepEqual(await dbPair(), [null, null, { lat: null, lng: null }]);
    return { cleared: true };
  });
  await s.caseRun('API-COORD-UPDATE-ONE-SIDE-ON-EMPTY-REJECTED', T, 'Đang không có tọa độ, chỉ gửi vĩ độ', 'PUT {latitude: 9}', 'HTTP 400, DB không đổi', async () => {
    const before = await snap(cid);
    const r = await put({ latitude: 9 });
    s.observe({ status: r.status, message: r.data.message });
    s.assert.equal(r.status, 400);
    s.assert.equal(await snap(cid), before);
    return { message: r.data.message };
  });
  await s.caseRun('API-COORD-UPDATE-ZERO-PAIR', T, 'Đặt 0,0 rồi PUT bỏ qua tọa độ', 'PUT {latitude:0, longitude:0}; PUT {name}',
    'Lưu 0/0; lần PUT sau không làm mất 0', async () => {
      const r1 = await put({ latitude: 0, longitude: 0 });
      s.assert.equal(r1.status, 200);
      s.assert.deepEqual(await dbPair(), [0, 0, { lat: 0, lng: 0 }]);
      const r2 = await put({ name: 'Khu tọa độ 0' });
      s.assert.equal(r2.status, 200);
      s.assert.deepEqual(await dbPair(), [0, 0, { lat: 0, lng: 0 }]);
      return { pair: [0, 0] };
    });
  await s.caseRun('API-COORD-UPDATE-COORDINATES-JSON', T, 'Dùng dạng coordinates', 'PUT {coordinates:{lat:12,lng:107}}; PUT {coordinates:null}',
    'Lần 1: đồng bộ 12/107; lần 2: xóa cả cặp', async () => {
      const r1 = await put({ coordinates: { lat: 12, lng: 107 } });
      s.assert.equal(r1.status, 200);
      s.assert.deepEqual(await dbPair(), [12, 107, { lat: 12, lng: 107 }]);
      const r2 = await put({ coordinates: null });
      s.assert.equal(r2.status, 200);
      s.assert.deepEqual(await dbPair(), [null, null, { lat: null, lng: null }]);
      return { ok: true };
    });

  // ═══════════════ MỚI: ẢNH KHI SỬA ═══════════════
  const I = 'MOI-ANH';
  let imgId, oldPublicId;
  await s.caseRun('API-IMAGE-UPDATE-REPLACE-DELETES-OLD', I, 'Thay ảnh thành công', 'POST có ảnh, PUT ảnh mới', 'HTTP 200, ảnh mới lưu, ảnh cũ bị destroy', async () => {
    const c = await s.request('POST', '/api/cultivation-areas', form(base({ name: 'Khu ảnh sửa' }), true), C.token, true);
    imgId = c.data.data.id; const firstId = c.data.data.image.publicId;
    const d0 = s.cloudinaryDeleteCalls.length;
    const r = await s.request('PUT', '/api/cultivation-areas/' + imgId, form({ name: 'Khu ảnh sửa 2', version: c.data.data.version }, true), C.token, true);
    s.assert.equal(r.status, 200);
    oldPublicId = r.data.data.image.publicId;
    s.assert.notEqual(oldPublicId, firstId);
    s.assert.deepEqual(s.cloudinaryDeleteCalls.slice(d0).map(x => x.publicId), [firstId]);
    return { replaced: true };
  });
  await s.caseRun('API-IMAGE-UPDATE-DB-FAIL-ROLLBACK', I, 'Ảnh mới upload xong, Mongo update lỗi', 'failCommand update + PUT ảnh mới',
    'HTTP 500; ảnh mới bị destroy; ảnh cũ giữ nguyên trong DB và không bị destroy', async () => {
      const before = await snap(imgId), d0 = s.cloudinaryDeleteCalls.length, u0 = s.cloudinaryUploadCalls.length;
      const version = await versionOf(imgId);
      await s.enableFailCommand('update');
      const r = await s.request('PUT', '/api/cultivation-areas/' + imgId, form({ name: 'Khu ảnh lỗi DB', version }, true), C.token, true);
      await s.disableFailCommand();
      const deleted = s.cloudinaryDeleteCalls.slice(d0).map(x => x.publicId);
      s.observe({ status: r.status, uploads: s.cloudinaryUploadCalls.length - u0, deleted });
      s.assert.equal(r.status, 500);
      s.assert.equal(deleted.length, 1);
      s.assert.notEqual(deleted[0], oldPublicId);
      s.assert.equal(await snap(imgId), before);
      // Gỡ ảnh: chỉ xóa ảnh cũ sau khi lưu thành công.
      const d1 = s.cloudinaryDeleteCalls.length;
      const removed = await s.request('PUT', '/api/cultivation-areas/' + imgId, form({ version, removeImage: 'true' }), C.token, true);
      s.assert.equal(removed.status, 200);
      s.assert.equal(removed.data.data.image?.publicId ?? null, null);
      s.assert.deepEqual(s.cloudinaryDeleteCalls.slice(d1).map(x => x.publicId), [oldPublicId]);
      return { deleted };
    });
};
