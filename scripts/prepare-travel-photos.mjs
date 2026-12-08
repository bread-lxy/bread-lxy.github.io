import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDirectory = process.argv[2];
if (!sourceDirectory) throw new Error('Usage: node scripts/prepare-travel-photos.mjs <original-photo-directory>');

// The review numbers stay stable even when the carousel order changes.
const sources = [
  ['01', '1.jpg', '岩洞与人物', '黑色岩洞前站着穿深色外套的人，洞口外是蓝天与白云'],
  ['02', '2.png', '风中的山野', '蓝天和云层下，穿格纹长裤的人站在金色草坡上'],
  ['03', '3.jpg', '夕照墙边', '戴帽子的人靠在斑驳的墙边，夕阳照亮墙面与衣服'],
  ['04', '4.jpg', '雾中', '浓雾中的高大剑形装置与下方行走的人'],
  ['05', '5.jpg', '彩色窗光', '高挑的石柱之间排列着红黄蓝绿色彩窗'],
  ['06', '6.png', '海崖', '深色柱状岩壁旁翻起白色海浪，远处是雪山与海面'],
  ['07', '1a2cde81-7c83-4d13-9c80-d8fbc0050bcd.png', '海岸与远处的人', '阴云下的黑色海滩与白色浪花，远处两个人站在岸边'],
  ['08', '1d0939881d853c30a6f4ab3d178c6bf3.jpg', '雾中山坡', '山坡上的数座剑形装置逐渐隐入灰色浓雾'],
  ['09', '2bfc559ba30fed0e718b8532d87aac27.jpg', '日落与折叠椅', '日落的粉橙色云层下，一个人坐在荒原上的折叠椅中'],
  ['10', '2fbd163c-1494-4f92-8e69-8c1e05489c42.png', '远处的人影', '灰蓝天空下，几个人站在海边草地的远处'],
  ['11', '3a5b7ee7bfec3cf50e2df17350a5afd5.jpg', '海滩与遮阳伞', '浅色沙滩上排列着躺椅和收拢的条纹遮阳伞，后方是蓝色海面'],
  ['12', '3f5f674103ebc90b261d1d70e62fa653.jpg', '山脊上的人物', '灰蓝天空下，一个人站在金色岩石山脊上'],
  ['13', '7c1acd9dc40e0ee1d2bbe86ac7cf752b.jpg', '雪地与海岸', '一个人蹲坐在海边覆雪的草地上，后方是岩石与海湾'],
  ['14', '7c88f0e96a9b97ba967f767b42a25fc2.jpg', '海边雕塑', '蓝色天空与平静海面前，一座银色舟形雕塑立在石台上'],
  ['15', '8f52a99a7c31ef6929bebf245f3e37d3.jpg', '彩光与立柱', '金色光线照亮高大的立柱，右侧彩窗呈现蓝绿与红色'],
  ['16', '11a9c925-a6ab-4bbd-b1d1-df89eecbf282.png', '雪地秋千', '穿深色衣服的人坐在秋千上，身后地面覆盖薄雪'],
  ['17', '128e998d-a4cd-4181-8821-620a02bfe173.png', '海面与礁石', '俯视灰蓝色海面，白色浪花围绕岸边深色礁石'],
  ['18', '603f82490c746cc4f098c67e900434bc.jpg', '雪山与人物', '一个人站在积雪的山谷中，周围是陡峭的岩峰'],
  ['19', '6111d8f4e03bdf59632bbedec7db9e8b.jpg', '雾中的建筑', '灰色雾气中，一座人物雕像立在尖顶建筑前'],
  ['20', '51492b3f81d11166657172f3bacbfe39.jpg', '岩壁与海浪', '海浪冲向黑色石滩，左侧竖立着深色岩壁'],
  ['21', '645176ab-8b7e-4b34-91a6-f3b05b56ffd4.png', '荒原上的两个人', '两个人站在浅色山坡上，前方是开阔的荒原与沟壑'],
  ['22', '9328224e-5250-4515-8581-8ff670603a26.png', '地面雕塑', '开阔海岸的地面上摆放着数段浅色手指形状的雕塑'],
  ['23', '3663616224287eab8925a264345d930e.jpg', '雪地与山间建筑', '覆雪山坡上有一座石砌建筑与黄色十字架，远处有人行走'],
  ['24', 'a9c4565d-b128-4a63-bcbe-ecfd92887385.png', '冰雪与黑色碎石', '低处视角中的黑色碎石与薄雪，两侧是岩壁，右上方可见行人的腿部'],
  ['25', 'b444b369e4424f8bd27ee21d5160bcf6.jpg', '蓝色海面', '石阶和绿叶通向明亮的蓝色海面'],
  ['26', 'c3617699f13aab6c02f4659a1e56a45e.jpg', '林间人物', '戴帽子的人站在茂密树林中，身旁岩石覆盖绿色苔藓'],
  ['27', 'cf8ef667c01a1b7320efa038df874111.jpg', '星轨', '蓝紫色夜空中的星光形成弧形轨迹'],
  ['28', 'efb0e6d58a6a9cda98ffa1d172a66157.jpg', '店门前', '一个人站在温暖灯光照亮的店门旁，与门口的骷髅模型相对'],
  ['29', 'fc11549eb40c7d9b2d652bf1a4602ecf.jpg', '树冠与天光', '仰视层层绿色树冠，明亮天光从枝叶之间透入'],
  ['30', 'fe88c2d11b8332c67a78bbacd7f48895.jpg', '逆光中的人物', '穿浅色上衣的人侧身站在门边，阳光照亮头发与肩膀'],
];

const homepageIds = ['01', '02', '03', '04', '05', '06'];
const wallIds = ['02', '21', '29'];
const excluded = new Set([...homepageIds, ...wallIds]);
const stripOrder = sources.map(([id]) => id).filter(id => !excluded.has(id));
const animated = new Set([...wallIds, ...stripOrder]);
const profiles = {
  small: { edge: 640, quality: 80, bytes: 120000 },
  mobile: { edge: 768, quality: 80, bytes: 180000 },
  desktop: { edge: 1280, quality: 80, bytes: 350000 },
  full: { edge: 2560, quality: 86, bytes: 1000000 },
};
const outputDirectory = resolve(root, 'public/life/travel');
await mkdir(outputDirectory, { recursive: true });
await mkdir(resolve(root, 'docs/research'), { recursive: true });

async function encode(input, id, profileName) {
  const profile = profiles[profileName];
  let edge = profile.edge;
  for (;;) {
    const qualities = [...new Set([profile.quality, 80, 76, 72])].filter(value => value <= profile.quality);
    for (const quality of qualities) {
      const { data, info } = await sharp(input).autoOrient()
        .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
        .toColourspace('srgb').webp({ quality, effort: 5 }).toBuffer({ resolveWithObject: true });
      if (data.length > profile.bytes) continue;
      const metadata = await sharp(data).metadata();
      if (metadata.exif || metadata.xmp || metadata.iptc || metadata.icc || metadata.orientation) throw new Error(`Unexpected metadata in ${id}/${profileName}`);
      const filename = `travel-${id}-${profileName}.webp`;
      await writeFile(resolve(outputDirectory, filename), data);
      return { src: `/life/travel/${filename}`, width: info.width, height: info.height, bytes: data.length, quality, sha256: createHash('sha256').update(data).digest('hex') };
    }
    edge = Math.floor(edge * 0.9);
    if (edge < 320) throw new Error(`Cannot satisfy size budget without excessive reduction: ${id}/${profileName}`);
  }
}

const photos = {};
const records = [];
for (const [id, filename, title, alt] of sources) {
  const input = await readFile(resolve(sourceDirectory, filename));
  const metadata = await sharp(input).metadata();
  const variants = {};
  for (const name of ['small', ...(animated.has(id) ? ['mobile', 'desktop'] : []), 'full']) variants[name] = await encode(input, id, name);
  const full = variants.full;
  photos[id] = { id, title, media: {
    src: full.src, displaySrc: variants.small.src,
    mobileSrc: (variants.mobile || variants.small).src,
    textureSrc: (variants.desktop || variants.small).src,
    alt, width: full.width, height: full.height,
  } };
  records.push({ id, source: filename, sourceBytes: input.length, sourceSha256: createHash('sha256').update(input).digest('hex'), sourceWidth: metadata.width, sourceHeight: metadata.height, variants });
}

const header = `// Generated by scripts/prepare-travel-photos.mjs from user-supplied photographs.\nexport type TravelPhoto = {\n  id: string; title: string;\n  media: { src: string; displaySrc: string; mobileSrc: string; textureSrc: string; alt: string; width: number; height: number };\n};\n\n`;
await writeFile(resolve(root, 'content/travel-photos.ts'), header + `export const travelPhotos = ${JSON.stringify(photos, null, 2)} satisfies Record<string, TravelPhoto>;\n\nexport type TravelPhotoId = keyof typeof travelPhotos;\nexport const travelStripOrder = ${JSON.stringify(stripOrder)} as const satisfies readonly TravelPhotoId[];\n`);
const report = { source: 'User-supplied 照片素材 directory; original files remain outside public/', encoder: `sharp ${sharp.versions.sharp}`, color: 'sRGB; EXIF, XMP, IPTC and ICC metadata removed after auto-orientation', homepageIds, wallIds, stripOrder, profiles, records };
await writeFile(resolve(root, 'docs/research/travel-photos.json'), JSON.stringify(report, null, 2) + '\n');

const sum = (ids, variant) => records.filter(record => ids.includes(record.id)).reduce((total, record) => total + (record.variants[variant]?.bytes || 0), 0);
console.log(JSON.stringify({ photos: records.length, stripPhotos: stripOrder.length, encodedFiles: records.reduce((total, record) => total + Object.keys(record.variants).length, 0), homepageBytes: sum(homepageIds, 'small'), stripMobileBytes: sum(stripOrder, 'mobile'), stripDesktopBytes: sum(stripOrder, 'desktop'), wallMobileBytes: sum(wallIds, 'mobile'), wallDesktopBytes: sum(wallIds, 'desktop'), totalBytes: records.reduce((total, record) => total + Object.values(record.variants).reduce((subtotal, variant) => subtotal + variant.bytes, 0), 0) }, null, 2));
