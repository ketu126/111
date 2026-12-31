// Demo catalog. Dimensions are approximate millimetres (front width, height,
// depth) and mass is in grams. Variants refer to the original sprite sheets.
const pads = [
  {id:'ds', brand:'Sony', name:'DualSense', w:160,h:106,d:66,g:280, platforms:['PS5','PC','Android','iOS'], symmetric:true, colors:{冰川白:0,星尘红:5}},
  {id:'xbox', brand:'Microsoft', name:'Xbox Wireless Controller', w:153,h:102,d:61,g:287, platforms:['Xbox','PC','Android','iOS'], colors:{碳黑:1,波动蓝:2}},
  {id:'2c', brand:'8BitDo', name:'Ultimate 2C Wireless', w:147,h:103,d:61,g:200, platforms:['PC','Android'], radio:true, colors:{薄荷绿:6}},
  {id:'pro', brand:'Nintendo', name:'Switch Pro Controller', w:152,h:106,d:60,g:246, platforms:['Switch','PC'], colors:{曜石黑:4}},
  {id:'ds4', brand:'Sony', name:'DualShock 4', w:162,h:98,d:52,g:210, platforms:['PS4','PC','Android','iOS'], symmetric:true, colors:{熔岩红:8}},
  {id:'pro2', brand:'8BitDo', name:'Pro 2', w:154,h:101,d:65,g:228, platforms:['Switch','PC','Android','iOS'], symmetric:true, colors:{经典灰:3}},
  {id:'elite', brand:'Microsoft', name:'Xbox Elite Series 2', w:154,h:101,d:61,g:345, platforms:['Xbox','PC','Android','iOS'], colors:{雅黑:7}},
  {id:'edge', brand:'Sony', name:'DualSense Edge', w:160,h:106,d:66,g:325, platforms:['PS5','PC','Android','iOS'], symmetric:true, colors:{冰川白:9}},
  {id:'gc', brand:'Nintendo', name:'GameCube Controller', w:140,h:100,d:65,g:200, platforms:['GameCube'], wired:true, colors:{靛紫:11}},
  {id:'sn30', brand:'8BitDo', name:'SN30 Pro', w:144,h:63,d:33,g:114, platforms:['Switch','PC','Android','iOS'], symmetric:true, colors:{复古灰:10}}
];
const aliases={Sony:'索尼 playstation ps',Microsoft:'微软 xbox',Nintendo:'任天堂', '8BitDo':'八位堂'};
// Approximate left and right stick centres in the illustration's local pixels.
const stickPositions={
  ds:[[173,166],[338,166]], xbox:[[121,90],[325,172]],
  '2c':[[115,99],[320,179]], pro:[[118,94],[316,176]],
  ds4:[[186,175],[359,175]], pro2:[[177,166],[342,166]],
  elite:[[127,104],[343,189]], edge:[[191,171],[357,171]],
  gc:[[92,110],[314,208]], sn30:[[186,182],[352,182]]
};
for (const pad of pads) {
  pad.layout=pad.symmetric?'对称式':'非对称式';
  pad.connections=pad.wired?['有线']:['蓝牙','有线'];
  if (pad.radio) pad.connections.push('2.4 GHz');
  pad.image=Object.values(pad.colors)[0];
}
