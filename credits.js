const works=[
  ['Ferrari 458 Italia','vicent091036 · Yonggun','ferrari-458-italia-57bf6cc56931426e87494f554df1dab6'],
  ['2024 Xiaomi SU7 Max','Ddiaz Design','2024-xiaomi-su7-max-db30dd1e254243b4ba002c6ce65df052','by-nc-sa'],
  ['2024 Tesla Model 3','RBLXSupercars','2024-tesla-model-3-fd22be415215453693d67e33aa7812d0'],
  ['Tesla Model 3 2024','brandonleong28','tesla-model-3-2024-36c52f3f89f6439c90310f14e8ff33f2'],
  ['BMW M4 Competition M Package','𝙎𝙍𝙏 𝙋𝙚𝙧𝙛𝙤𝙢𝙖𝙣𝙘𝙚™','bmw-m4-competition-m-package-5c0a2dafb1ad408d9fc9eeef9aee531b'],
  ['Bugatti Bolide 2024','vecarz · www.vecarz.com','bugatti-bolide-2024-wwwvecarzcom-8a0b3352bacd494d82927aad5ddd05b6'],
  ['Ford GT40 Mark II','vecarz · www.vecarz.com','ford-gt40-mark-ii-wwwvecarzcom-16e6376958604b3d83b541ee67f4b4c9']
];
const link=(a,b)=>`<a target="_blank" rel="noopener noreferrer" href="${b}">${a}</a>`;
export function creditHTML(){
  return `<h2>作品与素材署名</h2><div class="helpBody">
  <p>飞驰小队 · 晴湾岛是亲子非商业项目。车名与商标属于各自权利人，作品与车辆厂商无隶属关系。</p>
  <h3>精细车模与预览图</h3>
  <p>根据原作调整材质、压缩格式、车轮与比赛用模型细节，增加独立涂装、灯光和运动效果。小米模型及其改编部分沿用 CC BY-NC-SA 4.0，仅限非商业用途。点击车型或许可可查看来源。</p>
  ${works.map(([n,a,id,k='by'])=>`<p>${link(n,'https://sketchfab.com/3d-models/'+id)} · ${a} · ${link('CC '+k.toUpperCase()+' 4.0','https://creativecommons.org/licenses/'+k+'/4.0/')}</p>`).join('')}
  <p>环境光与天空来自 ${link('Poly Haven','https://polyhaven.com/')} 的 Studio Small 09、Venice Sunset 和 Kloofendal 48d Partly Cloudy (Pure Sky)，CC0。</p>
  <p>代码使用 Three.js、meshoptimizer、QRCode Generator、jsQR 和 ws。图像与部分音效经生成式工具制作。详见仓库内的 third-party-notices.txt。</p>
  </div>`
}
