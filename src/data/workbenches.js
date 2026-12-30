export const WORKBENCHES = [
  {
    key:'workbench',name:'Workbench',category:'Core',maxLevel:1,image:'https://cdn.shopify.com/s/files/1/0556/5795/5430/articles/Crafting-area-in-ARC-Raiders_ff4a4f45-d620-463f-bf6e-d35e5d7780d9.webp?v=1761925955',
    description:'Basic crafting station. Unlocks after playing one round.',
    levels:[
      {level:1,materials:[],note:'Play one round to unlock the Workbench.'}
    ]
  },
  {
    key:'gunsmith',name:'Gunsmith',category:'Weapons',maxLevel:4,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-gunsmith.jpg',
    description:'Weapons, ammunition and weapon modifications.',
    levels:[
      {level:1,materials:[['Metal Parts',20],['Rubber Parts',30]]},
      {level:2,materials:[['Rusted Tools',3],['Mechanical Components',5],['Wasp Driver',8]]},
      {level:3,materials:[['Rusted Gear',3],['Advanced Mechanical Components',5],['Sentinel Firing Core',4]]},
      {level:4,materials:[['Radial Presses',3],['Magnetic Accelerator',3],['Emperor Modulator',1]],note:'Requires the Outpost with 4 rooms.'}
    ]
  },
  {
    key:'gear-bench',name:'Gear Bench',category:'Equipment',maxLevel:3,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-gear-bench.jpg',
    description:'Augments, shields and defensive gear.',
    levels:[
      {level:1,materials:[['Plastic Parts',25],['Fabric',30]]},
      {level:2,materials:[['Power Cable',3],['Electrical Components',5],['Hornet Driver',5]]},
      {level:3,materials:[['Industrial Battery',3],['Advanced Electrical Components',5],['Bastion Cell',6]]}
    ]
  },
  {
    key:'medical-lab',name:'Medical Lab',category:'Medical',maxLevel:3,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-medical-lab.jpg',
    description:'Medical supplies, healing items and shield support.',
    levels:[
      {level:1,materials:[['Fabric',50],['ARC Alloy',6]]},
      {level:2,materials:[['Cracked Bioscanner',2],['Durable Cloth',5],['Tick Pod',8]]},
      {level:3,materials:[['Rusted Shut Medical Kit',3],['Antiseptic',8],['Surveyor Vault',5]]}
    ]
  },
  {
    key:'explosives-station',name:'Explosives Station',category:'Explosives',maxLevel:3,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-explosives-station.jpg',
    description:'Grenades, mines, traps and other explosives.',
    levels:[
      {level:1,materials:[['Chemicals',50],['ARC Alloy',6]]},
      {level:2,materials:[['Synthesized Fuel',3],['Crude Explosives',5],['Pop Trigger',5]]},
      {level:3,materials:[['Laboratory Reagents',3],['Explosive Compound',5],['Rocketeer Driver',3]]}
    ]
  },
  {
    key:'utility-station',name:'Utility Station',category:'Utility',maxLevel:3,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-utility-station.jpg',
    description:'Gadgets, movement tools, utility items and field equipment.',
    levels:[
      {level:1,materials:[['Plastic Parts',50],['ARC Alloy',6]]},
      {level:2,materials:[['Damaged Heat Sink',2],['Electrical Components',5],['Snitch Scanner',6]]},
      {level:3,materials:[['Fried Motherboard',3],['Advanced Electrical Components',5],['Leaper Pulse Unit',4]]}
    ]
  },
  {
    key:'refiner',name:'Refiner',category:'Materials',maxLevel:3,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-refiner.jpg',
    description:'Refines scavenged materials into advanced crafting components.',
    levels:[
      {level:1,materials:[['Metal Parts',60],['ARC Powercell',5]]},
      {level:2,materials:[['Toasters',3],['ARC Motion Core',5],['Fireball Burner',8]]},
      {level:3,materials:[['Motor',3],['ARC Circuitry',10],['Bombardier Cell',6]]}
    ]
  },
  {
    key:'research-station',name:'Research Station',category:'Research',maxLevel:4,image:'https://static.allthings.how/wp-content/uploads/2026/10/arc-raiders-thumb-workshop-station-research-station.jpg',
    description:'Outpost research station for researching items and weapons.',
    levels:[
      {level:1,materials:[['Mini Pump',3],['Planks',35],['Battered Paperback',5]],note:'Requires the Outpost with 1 room.'},
      {level:2,materials:[['Calculator',3],['Raider Logbook',3],['Skulker Targeter',5]],note:'Requires the Outpost with 2 rooms.'},
      {level:3,materials:[['Differential Microphone',3],['Exodus Technical Handbook',3],['Bully Fragmenter',6]],note:'Requires the Outpost with 3 rooms.'},
      {level:4,materials:[['Thermal Shaker',3],['ARC Data Module',3],['Frigate Inductor',1]],note:'Requires the Outpost with the matching room count: 1 room.'}
    ]
  }
]

export const WORKBENCH_DATA_SOURCE = 'https://ggforums.com/trackers/arc-raiders/quests'
export const WORKBENCH_IMAGE_CREDIT = 'https://www.allthings.how/arc-raiders-how-to-get-the-research-station/'
export const WORKBENCH_IMAGE_SOURCE = 'https://arcraiders.wiki/wiki/Category:Workshop_images'
