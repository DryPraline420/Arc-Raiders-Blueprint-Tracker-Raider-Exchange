export const WORKBENCHES = [
  {
    key:'workbench',name:'Workbench',category:'Core',maxLevel:1,image:'https://arcraiders.wiki/w/images/0/0f/Workbench_1.png',
    description:'Basic crafting station. Unlocks after playing one round.',
    levels:[
      {level:1,materials:[],note:'Play one round to unlock the Workbench.'}
    ]
  },
  {
    key:'gunsmith',name:'Gunsmith',category:'Weapons',maxLevel:4,image:'https://arcraiders.wiki/w/images/8/81/Gunsmith_1.png',
    description:'Weapons, ammunition and weapon modifications.',
    levels:[
      {level:1,materials:[['Metal Parts',20],['Rubber Parts',30]]},
      {level:2,materials:[['Rusted Tools',3],['Mechanical Components',5],['Wasp Drivers',8]]},
      {level:3,materials:[['Rusted Gear',3],['Advanced Mechanical Components',5],['Sentinel Firing Cores',4]]},
      {level:4,materials:[['Radial Presses',3],['Magnetic Accelerators',3],['Emperor Modulator',1]],note:'Requires the Outpost.'}
    ]
  },
  {
    key:'gear-bench',name:'Gear Bench',category:'Equipment',maxLevel:3,image:'https://arcraiders.wiki/w/images/a/a9/Gear_Bench_1.png',
    description:'Augments, shields and defensive gear.',
    levels:[
      {level:1,materials:[['Plastic Parts',25],['Fabric',30]]},
      {level:2,materials:[['Power Cables',3],['Electrical Components',5],['Hornet Drivers',5]]},
      {level:3,materials:[['Industrial Batteries',3],['Advanced Electrical Components',5],['Bastion Cells',6]]}
    ]
  },
  {
    key:'medical-lab',name:'Medical Lab',category:'Medical',maxLevel:3,image:'https://arcraiders.wiki/w/images/f/fc/Medical_Lab_1.png',
    description:'Medical supplies, healing items and shield support.',
    levels:[
      {level:1,materials:[['Fabric',50],['ARC Alloy',6]]},
      {level:2,materials:[['Cracked Bioscanners',2],['Durable Cloth',5],['Tick Pods',8]]},
      {level:3,materials:[['Rusted Shut Medical Kits',3],['Antiseptic',8],['Surveyor Vaults',5]]}
    ]
  },
  {
    key:'explosives-station',name:'Explosives Station',category:'Explosives',maxLevel:3,image:'https://arcraiders.wiki/w/images/5/51/Explosives_Station_1.png',
    description:'Grenades, mines, traps and other explosives.',
    levels:[
      {level:1,materials:[['Chemicals',50],['ARC Alloy',6]]},
      {level:2,materials:[['Synthesized Fuel',3],['Crude Explosives',5],['Pop Triggers',5]]},
      {level:3,materials:[['Laboratory Reagents',3],['Explosive Compound',5],['Rocketeer Drivers',3]]}
    ]
  },
  {
    key:'utility-station',name:'Utility Station',category:'Utility',maxLevel:3,image:'https://arcraiders.wiki/w/images/f/ff/Utility_Station_1.png',
    description:'Gadgets, movement tools, utility items and field equipment.',
    levels:[
      {level:1,materials:[['Plastic Parts',50],['ARC Alloy',6]]},
      {level:2,materials:[['Damaged Heat Sinks',2],['Electrical Components',5],['Snitch Scanners',6]]},
      {level:3,materials:[['Fried Motherboards',3],['Advanced Electrical Components',5],['Leaper Pulse Units',4]]}
    ]
  },
  {
    key:'refiner',name:'Refiner',category:'Materials',maxLevel:3,image:'https://arcraiders.wiki/w/images/f/f6/Refiner_1.png',
    description:'Refines scavenged materials into advanced crafting components.',
    levels:[
      {level:1,materials:[['Metal Parts',60],['ARC Powercells',5]]},
      {level:2,materials:[['Toasters',3],['ARC Motion Cores',5],['Fireball Burners',8]]},
      {level:3,materials:[['Motors',3],['ARC Circuitry',10],['Bombardier Cells',6]]}
    ]
  },
  {
    key:'research-station',name:'Research Station',category:'Research',maxLevel:4,image:'https://arcraiders.wiki/w/images/8/89/Research_Station_1.png',
    description:'Outpost research station for researching items and weapons.',
    levels:[
      {level:1,materials:[['Mini Pumps',3],['Planks',35],['Battered Paperbacks',5]],note:'Requires the Outpost.'},
      {level:2,materials:[['Calculators',3],['Raider Logbooks',3],['Skulker Targeters',5]],note:'Requires the Outpost.'},
      {level:3,materials:[['Differential Microphones',3],['Exodus Technical Handbooks',3],['Bully Fragmenters',6]],note:'Requires the Outpost.'},
      {level:4,materials:[['Thermal Shakers',3],['ARC Data Modules',3],['Frigate Inductor',1]],note:'Requires the Outpost.'}
    ]
  }
]

export const WORKBENCH_DATA_SOURCE = 'https://ggforums.com/trackers/arc-raiders/quests'
export const WORKBENCH_IMAGE_SOURCE = 'https://arcraiders.wiki/wiki/Category:Workshop_images'
