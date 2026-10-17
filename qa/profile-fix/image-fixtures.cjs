'use strict';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
function crc32(buffer){let crc=0xffffffff;for(const byte of buffer){crc^=byte;for(let b=0;b<8;b++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
exports.png=png;
exports.pngAtSize=size=>{const extra=size-png.length;if(extra<12)throw Error('Requested PNG padding too small');const data=Buffer.alloc(extra-12),type=Buffer.from('npAD'),length=Buffer.alloc(4),crc=Buffer.alloc(4);length.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([type,data])));return Buffer.concat([png.subarray(0,-12),length,type,data,crc,png.subarray(-12)]);};
