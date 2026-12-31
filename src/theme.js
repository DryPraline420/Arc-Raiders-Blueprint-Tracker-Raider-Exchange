export const DEFAULT_THEME = {
  palette:'wasteland',font:'system',
  background:'#10130f',panel:'#171e16',border:'#303b2e',
  accent:'#b7e96d',accentSecondary:'#8ec4c0',accentTertiary:'#e1a35f',
  text:'#e8eee5',muted:'#98a48f',
  panelOpacity:96,radius:10,columns:3,cardSize:'normal',
  backgroundMode:'game-art',backgroundUrl:'',backgroundImage:'',
  showBackdrop:true,glow:true,
  matrixEnabled:false,matrixSpeed:4,matrixGlyphSet:'matrix',matrixEmoji:'⚔️🔧🛠️🛰️🧪🧬💊⚡🔋',matrixOpacity:0.32,matrixDensity:1
}

export const FONT_OPTIONS = [
  {value:'system',label:'System / Modern'},
  {value:'arial',label:'Arial / Clean'},
  {value:'verdana',label:'Verdana / Wide'},
  {value:'tahoma',label:'Tahoma / Compact'},
  {value:'trebuchet',label:'Trebuchet / Rounded'},
  {value:'georgia',label:'Georgia / Editorial'},
  {value:'times',label:'Times New Roman / Classic'},
  {value:'courier',label:'Courier New / Tactical Mono'},
  {value:'impact',label:'Impact / Heavy'}
]
export const FONT_STACKS = {
  system:'ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif',
  arial:'Arial,Helvetica,sans-serif',
  verdana:'Verdana,Geneva,sans-serif',
  tahoma:'Tahoma,Geneva,sans-serif',
  trebuchet:'"Trebuchet MS",sans-serif',
  georgia:'Georgia,serif',
  times:'"Times New Roman",Times,serif',
  courier:'"Courier New",monospace',
  impact:'Impact,Haettenschweiler,"Arial Narrow Bold",sans-serif'
}

export const THEME_PRESETS = {
  wasteland:{...DEFAULT_THEME,palette:'wasteland',label:'Wasteland',description:'Field green and weathered metal'},
  speranza:{...DEFAULT_THEME,palette:'speranza',label:'Speranza',description:'Warm concrete and salvage gold',background:'#17150f',panel:'#29251b',border:'#5b4c32',accent:'#e5b96b',accentSecondary:'#a2c1a5',accentTertiary:'#cc7952',text:'#fff4dc',muted:'#c5b99e'},
  neon:{...DEFAULT_THEME,palette:'neon',label:'Neon Raider',description:'Purple light and electric cyan',background:'#0b0817',panel:'#1a1329',border:'#543c6f',accent:'#d65cff',accentSecondary:'#39e4f5',accentTertiary:'#ff4b9c',text:'#fff4ff',muted:'#baa8c9'},
  stealth:{...DEFAULT_THEME,palette:'stealth',label:'Stealth Ops',description:'Low-glow tactical graphite',background:'#090e0b',panel:'#121a15',border:'#30473a',accent:'#8aaa91',accentSecondary:'#b1c2a1',accentTertiary:'#c0a46b',text:'#e7f0e8',muted:'#9ba99e',glow:false},
  'bright-ui':{...DEFAULT_THEME,palette:'bright-ui',label:'Bright UI',description:'Light parchment and slate',background:'#e8e7df',panel:'#f7f6f0',border:'#c6c8bf',accent:'#426b5b',accentSecondary:'#5f7d91',accentTertiary:'#a66b3e',text:'#242923',muted:'#5f6a61',backgroundMode:'none',showBackdrop:false,glow:false},
  ashfall:{...DEFAULT_THEME,palette:'ashfall',label:'Ashfall',description:'Ash charcoal and burnt orange',background:'#17100d',panel:'#241713',border:'#654033',accent:'#eb8552',accentSecondary:'#b9a089',accentTertiary:'#e2bd74',text:'#f6e9df',muted:'#b8a69a'},
  arctic:{...DEFAULT_THEME,palette:'arctic',label:'Arctic',description:'Ice blue and deep navy',background:'#08141e',panel:'#122535',border:'#31556a',accent:'#82d8ef',accentSecondary:'#9db8ff',accentTertiary:'#c1ecda',text:'#eaf7ff',muted:'#9cb9c8'},
  sakura:{...DEFAULT_THEME,palette:'sakura',label:'Sakura',description:'Soft rose and midnight plum',background:'#180d19',panel:'#281626',border:'#66425b',accent:'#f08db9',accentSecondary:'#c4a5ef',accentTertiary:'#f2c47d',text:'#fff0f7',muted:'#c6aabd'},
  hazard:{...DEFAULT_THEME,palette:'hazard',label:'Hazard',description:'Warning yellow and industrial black',background:'#12120b',panel:'#222116',border:'#5e5a2c',accent:'#e8e35d',accentSecondary:'#c4b27b',accentTertiary:'#e17b46',text:'#f6f4df',muted:'#b5b397'}
}
export function loadSavedTheme() {
  try {
    const stored=JSON.parse(localStorage.getItem('raider-theme')||'null')
    const merged={...DEFAULT_THEME,...(stored&&typeof stored==='object'?stored:{})}
    if(!FONT_STACKS[merged.font])merged.font='system'
    if(!THEME_PRESETS[merged.palette])merged.palette='wasteland'
    if(!['game-art','custom','none'].includes(merged.backgroundMode))merged.backgroundMode='game-art'
    if(!['compact','normal','large'].includes(merged.cardSize))merged.cardSize='normal'
    merged.matrixSpeed=Math.max(1,Math.min(10,Number(merged.matrixSpeed)||4))
    if(!['matrix','numbers','symbols','emoji'].includes(merged.matrixGlyphSet))merged.matrixGlyphSet='matrix'
    merged.matrixOpacity=Math.max(.04,Math.min(.7,Number(merged.matrixOpacity)||.22))
    if(!['0.5','1','1.4'].includes(String(merged.matrixDensity)))merged.matrixDensity=1
    if(typeof merged.matrixEmoji!=='string')merged.matrixEmoji=DEFAULT_THEME.matrixEmoji
    if(![1,2,3,4].includes(Number(merged.columns)))merged.columns=3
    return merged
  } catch { return {...DEFAULT_THEME} }
}
