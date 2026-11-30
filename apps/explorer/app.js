const canvas = document.querySelector('#graph');
const ctx = canvas.getContext('2d');
// Canvas text has no CSS inheritance: resolve the same identity font tokens as DOM.
const canvasFonts = { identity: null, body: 'Inter, system-ui', display: 'Inter, system-ui' };
function graphFont(weight, px, kind = 'body') {
  const identity = document.documentElement.dataset.arrowAdapt || 'core';
  if (canvasFonts.identity !== identity) {
    const styles = getComputedStyle(document.documentElement);
    canvasFonts.body = styles.getPropertyValue('--arrow-font-body').trim() || 'Inter, system-ui';
    canvasFonts.display = styles.getPropertyValue('--arrow-font-display').trim() || canvasFonts.body;
    canvasFonts.identity = identity;
  }
  return weight + ' ' + px + 'px ' + canvasFonts[kind];
}

const paletteDark = {
  collection: '#f1f1f3',
  project: '#f1f1f3',
  note: '#aaa7b4',
  file: '#9ea8b0',
  todo: '#aaa394',
  calendar_event: '#98aaa4',
  ravin_conversation: '#b7a4bf',
  memory: '#aa9da4',
  chat: '#8f949c',
  link: '#9aa0a7',
  person: '#b6b6ba',
  other: '#8f949c'
};

const paletteLight = {
  collection: '#171719',
  project: '#171719',
  note: '#65636d',
  file: '#59636b',
  todo: '#686258',
  calendar_event: '#536a62',
  ravin_conversation: '#725d7b',
  memory: '#6b5f65',
  chat: '#59616c',
  link: '#59616c',
  person: '#45454a',
  other: '#67676d'
};

function isDarkTheme() {
  return document.documentElement.classList.contains('dark');
}

function palette() {
  return isDarkTheme() ? paletteDark : paletteLight;
}

let graphIdentityThemeCache = null;
function graphTheme() {
  const root = document.documentElement;
  const identity = root.dataset.arrowAdapt || 'core';
  const dark = isDarkTheme();
  const key = identity + ':' + (dark ? 'dark' : 'light');
  if (graphIdentityThemeCache?.key === key) return graphIdentityThemeCache.value;
  const base = dark
    ? {
        edge: [166, 166, 174],
        edgeSelected: 'rgba(238,238,242,.42)',
        grid: 'rgba(255,255,255,.027)',
        label: '#77777f',
        hubLabel: '#c7c7cd',
        activeLabel: '#f5f5f6',
        ring: 'rgba(255,255,255,.10)',
        ringSelected: 'rgba(255,255,255,.52)',
        selectedNode: '#f5f5f6'
      }
    : {
        edge: [70, 70, 78],
        edgeSelected: 'rgba(25,25,28,.38)',
        grid: 'rgba(17,17,17,.045)',
        label: '#74747a',
        hubLabel: '#3d3d42',
        activeLabel: '#111113',
        ring: 'rgba(17,17,17,.11)',
        ringSelected: 'rgba(17,17,17,.44)',
        selectedNode: '#111113'
      };
  if (identity === 'core') {
    graphIdentityThemeCache = { key, value: base };
    return base;
  }
  // Canvas colors cannot inherit CSS variables directly. Read the active Adapt
  // accent once and use it for focus rings and selections, without mutating nodes.
  const accent = getComputedStyle(root).getPropertyValue('--arrow-adapt-primary').trim()
    || getComputedStyle(root).getPropertyValue('--arrow-accent-color').trim()
    || base.selectedNode;
  const variants = {
    bloom: {
      ...base, ringSelected:accent, selectedNode:accent,
      grid:dark ? 'rgba(231,166,219,.045)' : 'rgba(149,93,142,.05)',
    },
    haven: {
      ...base, ringSelected:accent, selectedNode:accent,
      grid:dark ? 'rgba(163,181,143,.034)' : 'rgba(88,112,91,.047)',
    },
    atelier: {
      ...base, selectedNode:accent, ringSelected:accent,
      grid:dark ? 'rgba(255,255,255,.012)' : 'rgba(25,25,25,.018)',
      ring:dark ? 'rgba(255,255,255,.055)' : 'rgba(25,25,25,.065)',
    },
    pulse: {
      ...base, ringSelected:accent, edgeSelected:accent, selectedNode:accent,
      grid:dark ? 'rgba(154,118,250,.075)' : 'rgba(114,81,201,.055)',
    },
  };
  const value = variants[identity] || base;
  graphIdentityThemeCache = { key, value };
  return value;
}

const labels = {
  collection: 'Collections',
  project: 'Projects',
  note: 'Notes',
  file: 'Files',
  todo: 'Todos',
  calendar_event: 'Calendar',
  ravin_conversation: 'RAVIN',
  memory: 'Memory',
  chat: 'Chats',
  link: 'Links',
  person: 'People',
  other: 'Other'
};

const LARGE_GROUP_THRESHOLD = 18;
const GROUP_PREVIEW_LIMIT = 12;
const INSPECTOR_CONTENT_LIMIT = 12;

const demoScreenshot = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600">
  <rect width="960" height="600" fill="#07070a"/>
  <rect x="24" y="24" width="912" height="552" rx="24" fill="#111118" stroke="#2a2a35"/>
  <rect x="48" y="50" width="190" height="500" rx="18" fill="#0b0b10" stroke="#24242d"/>
  <circle cx="77" cy="82" r="9" fill="#f3f3f5"/>
  <rect x="98" y="75" width="91" height="14" rx="7" fill="#d8d8de"/>
  <rect x="68" y="130" width="145" height="34" rx="10" fill="#1a1a22"/>
  <rect x="68" y="180" width="120" height="10" rx="5" fill="#565663"/>
  <rect x="68" y="208" width="132" height="10" rx="5" fill="#3e3e49"/>
  <rect x="68" y="236" width="104" height="10" rx="5" fill="#3e3e49"/>
  <rect x="270" y="54" width="628" height="74" rx="18" fill="#0d0d13" stroke="#24242d"/>
  <rect x="296" y="78" width="190" height="16" rx="8" fill="#e6e6ea"/>
  <rect x="296" y="103" width="290" height="8" rx="4" fill="#4b4b57"/>
  <rect x="270" y="150" width="300" height="180" rx="18" fill="#0d0d13" stroke="#24242d"/>
  <rect x="592" y="150" width="306" height="180" rx="18" fill="#0d0d13" stroke="#24242d"/>
  <rect x="270" y="352" width="628" height="198" rx="18" fill="#0d0d13" stroke="#24242d"/>
  <circle cx="335" cy="220" r="28" fill="#7767d8" opacity=".8"/>
  <circle cx="397" cy="238" r="13" fill="#73b7ff" opacity=".85"/>
  <circle cx="445" cy="202" r="9" fill="#f1b06d" opacity=".9"/>
  <line x1="335" y1="220" x2="397" y2="238" stroke="#7f7f91" opacity=".5"/>
  <line x1="397" y1="238" x2="445" y2="202" stroke="#7f7f91" opacity=".4"/>
  <rect x="620" y="182" width="200" height="13" rx="6.5" fill="#bdbdc6"/>
  <rect x="620" y="212" width="240" height="9" rx="4.5" fill="#4b4b57"/>
  <rect x="620" y="237" width="190" height="9" rx="4.5" fill="#3b3b45"/>
  <rect x="620" y="262" width="220" height="9" rx="4.5" fill="#3b3b45"/>
  <rect x="300" y="388" width="250" height="15" rx="7.5" fill="#cfcfd6"/>
  <rect x="300" y="420" width="510" height="9" rx="4.5" fill="#474752"/>
  <rect x="300" y="446" width="470" height="9" rx="4.5" fill="#3a3a45"/>
  <rect x="300" y="472" width="390" height="9" rx="4.5" fill="#3a3a45"/>
</svg>`);

const seedNodes = [
  { id:'p-nova', type:'project', title:'Nova Enduro', summary:'Resonant Bikes enduro frame and suspension project.', cluster:'Nova', source:'Relay', ai:true, recent:9, x:-280,y:-70 },
  { id:'n-linkage', type:'note', title:'Linkage Geometry', summary:'Progression, axle path, pivot layout, and packaging notes.', contentKind:'note_blocks', contentBlocks:[{type:'heading',text:'Nova linkage direction'},{type:'paragraph',text:'Target a progressive leverage curve while keeping the packaging compact around the jackshaft.'},{type:'bullet',text:'Keep the axle path meaningfully rearward early in travel.'},{type:'bullet',text:'Leave enough clearance around the shock and main pivot for service.'}], cluster:'Nova', source:'Relay Notes', ai:true, recent:8, x:-410,y:-185 },
  { id:'f-leverage', type:'file', title:'Leverage Analysis.pdf', summary:'Suspension leverage analysis and design snapshots.', contentKind:'file', fileName:'Leverage Analysis.pdf', mimeType:'application/pdf', fileSize:'2.4 MB', extractedPreview:'Leverage curve review: ratio starts high, trends downward through travel, and maintains useful progression near bottom-out.', cluster:'Nova', source:'Link Storage', ai:true, recent:7, x:-435,y:45 },
  { id:'t-prototype', type:'todo', title:'Prototype linkage', summary:'Prepare first physical linkage prototype.', contentKind:'todo', dueOn:'Sep 28', completed:false, cluster:'Nova', source:'Relay Planner', ai:true, recent:5, x:-245,y:125 },
  { id:'r-nova', type:'ravin_conversation', title:'Nova suspension discussion', summary:'RAVIN conversation about leverage ratio and jackshaft packaging.', cluster:'Nova', source:'RAVIN', ai:true, recent:10, x:-150,y:-180 },
  { id:'m-nova', type:'memory', title:'Nova design direction', summary:'Persistent project memory: progressive linkage and modular platform.', cluster:'Nova', source:'RAVIN Memory', ai:true, recent:9, x:-110,y:-25 },

  { id:'p-relay', type:'project', title:'Relay', summary:'Communication and productivity platform for students.', cluster:'Relay', source:'Link', ai:true, recent:10, x:250,y:-80 },
  { id:'n-launch', type:'note', title:'Launch checklist', summary:'Final cleanup and release checklist for Relay.', contentKind:'note_blocks', contentBlocks:[{type:'heading',text:'Before public release'},{type:'todo',text:'Verify sign-in and account linking',checked:true},{type:'todo',text:'Run chat send/receive regression checks',checked:true},{type:'todo',text:'Review remaining mobile layout issues',checked:false},{type:'todo',text:'Confirm public build has no owner-only UI',checked:false}], cluster:'Relay', source:'Relay Notes', ai:true, recent:10, x:390,y:-190 },
  { id:'t-release', type:'todo', title:'Public release cleanup', summary:'Finish remaining launch polish and regression checks.', cluster:'Relay', source:'Relay Planner', ai:true, recent:9, x:430,y:-15 },
  { id:'f-security', type:'file', title:'Security audit.md', summary:'Security review notes and vulnerability remediation log.', contentKind:'text', contentText:'Security pass\n\n• RLS enabled on private user data.\n• Server-only secrets remain out of browser bundles.\n• OAuth scopes reduced to the minimum needed.\n• Message and account actions are permission-checked.', fileName:'Security audit.md', mimeType:'text/markdown', fileSize:'18 KB', cluster:'Relay', source:'Link Storage', ai:true, recent:8, x:310,y:105 },
  { id:'r-field', type:'ravin_conversation', title:'Field + RAVIN integration', summary:'Design discussion for shared context retrieval.', cluster:'Relay', source:'RAVIN', ai:true, recent:10, x:120,y:55 },
  { id:'n-ui', type:'note', title:'Relay UI system', summary:'Glass mode, particles, dashboard widgets, and motion rules.', contentKind:'note_blocks', contentBlocks:[{type:'heading',text:'Motion rules'},{type:'paragraph',text:'Use particles for transitions that communicate hierarchy, not on every interaction.'},{type:'paragraph',text:'Glass panels should preserve legibility first; refraction and RGB edge effects are accents.'}], cluster:'Relay', source:'Relay Notes', ai:true, recent:7, x:135,y:-180 },

  { id:'p-school', type:'project', title:'School', summary:'Classes, homework, studying, and school planning.', cluster:'School', source:'Link', ai:true, recent:8, x:-30,y:300 },
  { id:'n-calc', type:'note', title:'Calculus review', summary:'Limits, continuity, conjugates, and special trig limits.', contentKind:'note_blocks', contentBlocks:[{type:'heading',text:'Limits review'},{type:'paragraph',text:'When direct substitution gives 0/0, factor or rationalize before taking the limit.'},{type:'bullet',text:'Conjugates are useful when square roots cause the indeterminate form.'},{type:'bullet',text:'Remember the special trig limit sin(x)/x → 1 as x → 0.'}], cluster:'School', source:'Relay Notes', ai:true, recent:7, x:-180,y:395 },
  { id:'f-psych', type:'file', title:'AP Psych study.pdf', summary:'Psychology reading and study material.', cluster:'School', source:'Link Storage', ai:true, recent:6, x:90,y:410 },
  { id:'t-homework', type:'todo', title:'Finish calculus assignment', summary:'Complete remaining calculus problems.', contentKind:'todo', dueOn:'Tomorrow', completed:false, cluster:'School', source:'Relay Planner', ai:true, recent:9, x:-165,y:245 },
  { id:'e-game', type:'calendar_event', title:'Football game', summary:'Game-day event from Relay calendar.', contentKind:'calendar_event', eventDate:'Friday', eventTime:'7:00 PM', eventDetails:'Team warmups and game-day block.', cluster:'School', source:'Relay Calendar', ai:true, recent:4, x:150,y:260 },

  { id:'img-relay', type:'file', title:'Relay dashboard screenshot.png', summary:'Captured UI reference from the Relay dashboard.', contentKind:'image', previewUrl:demoScreenshot, previewAlt:'Mock Relay dashboard screenshot preview', fileName:'Relay dashboard screenshot.png', mimeType:'image/png', fileSize:'412 KB', cluster:'Relay', source:'Link Storage', ai:true, recent:10, x:505,y:105 },

  { id:'p-field', type:'project', title:'Resonant Field', summary:'Shared knowledge engine connecting Resonant Assist products.', cluster:'Field', source:'Field', ai:true, recent:10, x:0,y:-10 },
  { id:'n-arch', type:'note', title:'Field architecture', summary:'Universal nodes, edges, adapters, permissions, and retrieval.', cluster:'Field', source:'Field Docs', ai:true, recent:10, x:-30,y:-155 },
  { id:'f-schema', type:'file', title:'Knowledge schemas', summary:'Portable node and edge JSON schemas.', contentKind:'file', fileName:'knowledge-node.schema.json', mimeType:'application/json', fileSize:'3 KB', extractedPreview:'Defines portable node identity, owner, type, title, source metadata, and timestamps for Field consumers.', cluster:'Field', source:'Field Core', ai:true, recent:10, x:35,y:135 }
];

const CUSTOM_NODE_KEY = 'resonant-field-explorer-custom-nodes-v1';

function loadCustomNodes() {
  try {
    const raw = localStorage.getItem(CUSTOM_NODE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(node => node && typeof node.id === 'string') : [];
  } catch {
    return [];
  }
}

function saveCustomNodes() {
  try {
    localStorage.setItem(CUSTOM_NODE_KEY, JSON.stringify(nodes.filter(node => node.custom)));
  } catch {
    // Local storage is a convenience for the prototype; Field still works without it.
  }
}

const nodes = [...seedNodes, ...loadCustomNodes()];

const edges = [
  ['p-nova','n-linkage',.95,'contains'], ['p-nova','f-leverage',.88,'contains'], ['p-nova','t-prototype',.82,'contains'],
  ['p-nova','r-nova',.91,'context'], ['p-nova','m-nova',.94,'memory'], ['r-nova','n-linkage',.89,'references'],
  ['f-leverage','n-linkage',.86,'supports'], ['m-nova','r-nova',.8,'derived from'],
  ['p-relay','n-launch',.93,'contains'], ['p-relay','t-release',.9,'contains'], ['p-relay','f-security',.82,'contains'],
  ['p-relay','r-field',.8,'context'], ['p-relay','n-ui',.78,'contains'], ['p-relay','img-relay',.84,'contains'], ['r-field','p-field',.95,'references'],
  ['p-school','n-calc',.86,'contains'], ['p-school','f-psych',.8,'contains'], ['p-school','t-homework',.87,'contains'],
  ['p-school','e-game',.7,'contains'], ['n-calc','t-homework',.9,'related'],
  ['p-field','n-arch',.96,'contains'], ['p-field','f-schema',.92,'contains'], ['p-field','r-field',.94,'context'],
  ['p-field','p-relay',.72,'powers'], ['p-field','p-nova',.42,'cross-project'], ['p-field','p-school',.36,'cross-project']
].map(([a,b,strength,type], i) => ({ id:'e'+i, a,b,strength,type }));

const state = {
  filters: new Set(Object.keys(labels)),
  selected: null,
  hovered: null,
  query: '',
  view: 'all',
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  dragging: false,
  dragStart: null,
  expandedGroups: new Set(),
  animation: null,
  animationFrame: 0
};

let width = 0;
let height = 0;
let dpr = 1;

function setupFilters() {
  const holder = document.querySelector('#filters');
  for (const type of Object.keys(labels)) {
    const count = nodes.filter(n => n.type === type).length;
    const button = document.createElement('button');
    button.className = 'filter active';
    button.dataset.type = type;
    button.innerHTML = `<span class="filter-left"><i class="dot"></i>${labels[type]}</span><span class="filter-count">${count}</span>`;
    button.dataset.type = type;
    button.addEventListener('click', () => {
      if (state.filters.has(type)) state.filters.delete(type); else state.filters.add(type);
      button.classList.toggle('active', state.filters.has(type));
      if (state.selected && !isVisible(getNode(state.selected))) selectNode(null);
      updateStats();
      fitGraph();
    });
    holder.appendChild(button);
  }
}

let nodeIndex = new Map(nodes.map(n=>[n.id,n]));
let graphRevision = 0;
function reindex() { nodeIndex=new Map(nodes.map(n=>[n.id,n])); graphRevision++; }
function getNode(id) { return nodeIndex.get(id); }

function clusterAnchor(cluster) {
  if (!cluster) return null;
  return nodes.find(node => (node.type === 'project' || node.type === 'collection') && node.cluster.toLowerCase() === cluster.toLowerCase()) || null;
}

function customNodePosition(cluster) {
  const anchor = clusterAnchor(cluster);
  if (anchor) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 95 + Math.random() * 75;
    return {
      x: anchor.x + Math.cos(angle) * radius,
      y: anchor.y + Math.sin(angle) * radius
    };
  }

  return {
    x: (Math.random() - .5) * 480,
    y: (Math.random() - .5) * 360
  };
}

function attachCustomNode(node) {
  const anchor = clusterAnchor(node.cluster);
  if (!anchor || anchor.id === node.id) return;
  const edgeId = `custom-${anchor.id}-${node.id}`;
  if (edges.some(edge => edge.id === edgeId)) return;
  edges.push({
    id: edgeId,
    a: anchor.id,
    b: node.id,
    strength: .78,
    type: 'contains'
  });
}

for (const node of nodes.filter(node => node.custom)) attachCustomNode(node);

function buildVisibilityContext() {
  const childrenByParent = new Map();

  for (const edge of edges) {
    if (edge.type !== 'contains') continue;
    const children = childrenByParent.get(edge.a) || [];
    children.push(edge.b);
    childrenByParent.set(edge.a, children);
  }

  const previewByParent = new Map();
  for (const [parentId, childIds] of childrenByParent) {
    if (childIds.length <= LARGE_GROUP_THRESHOLD) continue;

    const preview = childIds
      .map(id => getNode(id))
      .filter(Boolean)
      .sort((a, b) =>
        Number(b.recent || 0) - Number(a.recent || 0)
        || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
        || String(a.title || '').localeCompare(String(b.title || ''))
      )
      .slice(0, GROUP_PREVIEW_LIMIT)
      .map(node => node.id);

    previewByParent.set(parentId, new Set(preview));
  }

  constellationPreviewIds=new Map([...previewByParent].map(([id,set])=>[id,new Set([...set].slice(0,8))]));
  return { childrenByParent, previewByParent };
}

function directChildren(parentId, context = buildVisibilityContext()) {
  return (context.childrenByParent.get(parentId) || [])
    .map(id => getNode(id))
    .filter(Boolean);
}

function isLargeGroupId(parentId, context = buildVisibilityContext()) {
  return (context.childrenByParent.get(parentId)?.length || 0) > LARGE_GROUP_THRESHOLD;
}

function isVisible(node, context = buildVisibilityContext()) {
  if (!node || !state.filters.has(node.type)) return false;
  if (state.view === 'projects' && node.type !== 'project' && node.type !== 'collection') return false;
  if (state.view === 'recent' && node.recent < 8) return false;

  if (!state.query && node.parentId && isLargeGroupId(node.parentId, context)) {
    if (state.selected !== node.id) {
      const expanded=state.expandedGroups.has(node.parentId);
      if (!expanded && !constellationEnabled) return false;
      const preview=context.previewByParent.get(node.parentId);
      if (!preview?.has(node.id)) return false;
      if(constellationEnabled&&!expanded&&!constellationPreviewIds.get(node.parentId)?.has(node.id))return false;
    }
  }

  if (
    node.lodMinScale &&
    state.scale < node.lodMinScale &&
    !state.query &&
    state.selected !== node.id &&
    !state.expandedGroups.has(node.parentId) && !constellationEnabled
  ) return false;

  if (state.query) {
    const q = state.query.toLowerCase();
    const hay = `${node.title} ${node.summary} ${node.cluster} ${node.type} ${node.url ?? node.rawMetadata?.url ?? ''} ${node.contentText ?? ''} ${node.extractedPreview ?? ''} ${(node.contentBlocks ?? []).map(block => block.text ?? '').join(' ')}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }

  return true;
}

function visibleNodes(context = buildVisibilityContext()) {
  if(constellationEnabled&&!listMode&&!neighborhoodOnly) return galaxyScope(context);
  return nodes.filter(node => isVisible(node, context));
}

let initialFitDone = false;

function resize() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);

  if (!initialFitDone && width > 0 && height > 0) {
    initialFitDone = true;
    fitGraph();
  } else if(constellationEnabled&&width>0&&height>0) {
    fitGraph();
  } else {
    render();
  }
}

// Atlas Constellation: view-only coordinates. Never mutate saved node positions or edges.
let constellationEnabled = true;
let constellationLayout = new Map();
let constellationKey = '';
let constellationVisibleCount = 0;
let constellationFrame = 0;
let constellationLastFrame = 0;
let constellationPointer = null;
let constellationColors = null;
let constellationRootId=null;
let constellationParents=new Map();
let constellationBounds=null;
let constellationYaw=.35, constellationPitch=.28, constellationTick=0, constellationStretch=1;
let galaxyPath=[], galaxyPage=0, galaxyTotal=0, galaxyCenter=null, galaxyRevision=-1;
let galaxyDrag=null, galaxyVelocity={yaw:0,pitch:0}, galaxySprings=new Map(), galaxyFlight=null;
const GALAXY_PAGE=24;
let constellationPose=new Map(), constellationScreenNodes=new Map();
let constellationPreviewIds=new Map();
constellationPreviewIds.clear();
function constellationSeed(id){let n=2166136261;for(const ch of String(id)){n=Math.imul(n^ch.charCodeAt(0),16777619);}return (n>>>0)/4294967296;}
function galaxyScope(context) {
  if(galaxyRevision!==graphRevision){
    galaxyRevision=graphRevision;galaxyPath=galaxyPath.filter(id=>Boolean(getNode(id)));galaxyPage=0;galaxySprings.clear();galaxyFlight=null;
  }
  const match=n=>state.filters.has(n.type)&&(state.view!=='projects'||['project','collection'].includes(n.type))&&(state.view!=='recent'||n.recent>=8)&&(!state.query||isVisible(n,context));
  const root=nodes.find(n=>n.sourceType==='field_root')||nodes.find(n=>n.id==='virtual:field:root')||null;
  const focus=galaxyPath.length?getNode(galaxyPath[galaxyPath.length-1]):null;
  galaxyCenter=state.query?null:focus||root;
  let members=[];
  if(state.query)members=nodes.filter(match);
  else if(focus){
    members=directChildren(focus.id,context);
    // Leaf nodes retain their local scene; a cluster with no contains edges
    // can still expose its actual linked knowledge.
    if(!members.length)members=edges.filter(e=>e.a===focus.id||e.b===focus.id).map(e=>getNode(e.a===focus.id?e.b:e.a)).filter(Boolean);
    members=members.filter(match);
  }else {
    const primary=nodes.filter(n=>['collection','project'].includes(n.type)&&n.id!==root?.id&&n.sourceType!=='virtual_cluster');
    // Show workspace and its immediate collections; defer deeper task buckets.
    const rootChildren=new Set(root?directChildren(root.id,context).map(n=>n.id):[]);
    const primaryIds=new Set(primary.map(n=>n.id));
    const parents=new Map();
    for(const e of edges)if(e.type==='contains'&&!parents.has(e.b))parents.set(e.b,e.a);
    members=primary.filter(n=>{
      const parent=n.parentId||parents.get(n.id);
      return !root||rootChildren.has(n.id)||rootChildren.has(parent)||!primaryIds.has(parent);
    }).filter(match);
    if(!members.length&&!root)members=nodes.filter(match);
  }
  members=[...new Map(members.filter(n=>n.id!==galaxyCenter?.id).map(n=>[n.id,n])).values()];
  members.sort((a,b)=>Number(['collection','project'].includes(b.type))-Number(['collection','project'].includes(a.type))||String(a.title||a.id).localeCompare(String(b.title||b.id))||String(a.id).localeCompare(String(b.id)));
  galaxyTotal=members.length;galaxyPage=Math.min(galaxyPage,Math.max(0,Math.ceil(galaxyTotal/GALAXY_PAGE)-1));
  const page=members.slice(galaxyPage*GALAXY_PAGE,(galaxyPage+1)*GALAXY_PAGE);
  if(galaxyCenter)return [galaxyCenter,...page];
  return page;
}
function galaxyLayout(items,centerId,relationships) {
  const positions=new Map(),parents=new Map();
  const members=items.filter(n=>n.id!==centerId);
  if(centerId)positions.set(centerId,{x:0,y:0,z:0});
  const count=members.length;
  // A spatial shell, not a flat ring. A deterministic spiral distributes
  // points over the sphere; small variation gives every cluster character.
  members.forEach((n,i)=>{
    const u=1-2*(i+.5)/Math.max(1,count);
    const angle=i*2.399963229728653+.45;
    const r=(count<=7?220:250)*( .88+constellationSeed(n.id)*.24);
    const a=Math.sqrt(Math.max(0,1-u*u));
    positions.set(n.id,{x:r*a*Math.cos(angle),y:r*u,z:r*a*Math.sin(angle)});
  });
  const ids=new Set(items.map(n=>n.id));
  for(const e of relationships)if(e.type==='contains'&&ids.has(e.a)&&ids.has(e.b)&&!parents.has(e.b))parents.set(e.b,e.a);
  return {positions,parents,rootId:centerId};
}
function galaxyReduced(){
  const d=document.documentElement.dataset;
  return d.arrowMotion==='reduce'||(d.arrowMotion!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function galaxyNavigationUI(){
  if(!galaxyBar)return;
  galaxyBar.hidden=!constellationEnabled||listMode;
  const title=galaxyPath.map(id=>getNode(id)?.title||'Collection').join(' / ');
  const crumb=title?'My Field / '+title:'My Field / Overview';
  if(galaxyCrumb.textContent!==crumb)galaxyCrumb.textContent=crumb;
  galaxyBack.disabled=!galaxyPath.length;
  const pages=Math.max(1,Math.ceil(galaxyTotal/GALAXY_PAGE));
  galaxyPager.hidden=pages<=1;
  galaxyPrev.disabled=galaxyPage===0;galaxyNext.disabled=galaxyPage>=pages-1;
  const label=(galaxyPage+1)+' / '+pages;if(galaxyPageLabel.textContent!==label)galaxyPageLabel.textContent=label;
}
function galaxyClearInspector(){
  state.selected=null;state.hovered=null;state.expandedGroups.clear();
  const inspector=document.querySelector('#inspector');
  inspector.classList.remove('open');
  inspector.innerHTML='<div class="empty-state"><div class="empty-icon">✦</div><h2>Select a node</h2><p>Open anything in Atlas to inspect its content and relationships.</p></div>';
}
function galaxyNavigate(node){
  if(!node)return;
  const children=directChildren(node.id);
  if(!children.length&&!['collection','project'].includes(node.type)){
    selectNode(node.id);fitGraph();return;
  }
  if(node.id===galaxyCenter?.id){selectNode(node.id);fitGraph();return;}
  const from=constellationScreenNodes.get(node.id);
  if(node.sourceType==='field_root'){galaxyPath=[];}
  else if(galaxyPath.includes(node.id)){galaxyPath=galaxyPath.slice(0,galaxyPath.indexOf(node.id)+1);}
  else galaxyPath.push(node.id);
  galaxyClearInspector();neighborhoodOnly=false;navigation.querySelector('#atlas-neighborhood').setAttribute('aria-pressed','false');
  if(state.query){state.query='';document.querySelector('#searchInput').value='';}
  galaxyPage=0;galaxySprings.clear();galaxyVelocity={yaw:0,pitch:0};constellationKey='';galaxyFlight=null;
  stopRevealAnimation();updateStats();fitGraph();
  if(!galaxyReduced()){
    const target={scale:state.scale,x:state.offsetX,y:state.offsetY};
    galaxyFlight={start:performance.now(),duration:530,target,from:{scale:target.scale*.42,x:from?from.x-width/2:target.x,y:from?from.y-height/2:target.y}};
    render();
  }
}
function galaxyGoBack(){
  if(!galaxyPath.length){selectNode(null);return;}
  galaxyPath.pop();galaxyPage=0;galaxyClearInspector();galaxySprings.clear();galaxyFlight=null;constellationKey='';
  stopRevealAnimation();updateStats();fitGraph();
}

function constellationStyle() {
  const d = document.documentElement.dataset;
  if(d.arrowExperience === 'quiet' || d.arrowAdapt === 'haven') return 'quiet';
  if(d.arrowExperience === 'glass' || d.arrowAdapt === 'bloom') return 'fluid';
  if(d.arrowExperience === 'dynamic' || d.arrowAdapt === 'pulse') return 'pulse';
  if(d.arrowAdapt === 'atelier') return 'technical';
  return 'core';
}
function constellationPalette() {
  if(constellationColors) return constellationColors;
  const root = document.documentElement;
  const css = getComputedStyle(root);
  const fallback = isDarkTheme() ? '#eeeeef' : '#20232a';
  return constellationColors = {
    primary:css.getPropertyValue('--arrow-accent-color').trim() || fallback,
    secondary:css.getPropertyValue('--arrow-accent-secondary-color').trim() || fallback,
    contrast:fallback
  };
}
function constellationMotion() {
  const d = document.documentElement.dataset;
  return constellationEnabled && !listMode && !document.hidden && width>0 && height>0 &&
    constellationVisibleCount>0 && constellationVisibleCount<=100 &&
    constellationStyle()!=='quiet' && d.arrowMotion!=='reduce' &&
    (d.arrowMotion==='full' || !matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function constellationRefresh() {
  constellationColors=null;
  render();
}
function scheduleConstellationFrame() {
  if((!constellationMotion()&&!galaxyFlight) || state.animation) {
    if(constellationFrame) cancelAnimationFrame(constellationFrame);
    constellationFrame=0; return;
  }
  if(constellationFrame) return;
  constellationFrame=requestAnimationFrame(now=>{
    constellationFrame=0;
    if((!constellationMotion()&&!galaxyFlight) || state.animation) return;
    if(now-constellationLastFrame>=16 && !state.dragging) {
      constellationLastFrame=now; render(now);
    } else scheduleConstellationFrame();
  });
}
function buildConstellationLayout(items, relationships) {
  const byId=new Map(items.map(n=>[n.id,n]));
  const compare=(a,b)=>Number(['collection','project'].includes(b.type))-Number(['collection','project'].includes(a.type))||String(a.title||a.id).localeCompare(String(b.title||b.id))||String(a.id).localeCompare(String(b.id));
  const candidates=new Map();
  for(const e of relationships) {
    if(e.type!=='contains'||e.a===e.b||!byId.has(e.a)||!byId.has(e.b))continue;
    const list=candidates.get(e.a)||[];
    if(!list.includes(e.b))list.push(e.b);
    candidates.set(e.a,list);
  }
  const root=items.find(n=>n.sourceType==='field_root')||items.find(n=>n.id==='virtual:field:root')||null;
  const incoming=new Set([...candidates.values()].flat());
  const parents=new Map(),children=new Map(),seen=new Set();
  function traverse(id) {
    const queue=[id];seen.add(id);
    for(let q=0;q<queue.length;q++){
      const parent=queue[q];
      const list=(candidates.get(parent)||[]).map(id=>byId.get(id)).sort((a,b)=>Number(b.parentId===parent)-Number(a.parentId===parent)||compare(a,b));
      for(const child of list){
        if(seen.has(child.id))continue;
        seen.add(child.id);parents.set(child.id,parent);
        if(!children.has(parent))children.set(parent,[]);
        children.get(parent).push(child.id);queue.push(child.id);
      }
    }
  }
  if(root)traverse(root.id);
  const forest=[];
  const ordered=items.slice().sort((a,b)=>Number(incoming.has(a.id))-Number(incoming.has(b.id))||compare(a,b));
  for(const n of ordered){if(!seen.has(n.id)){forest.push(n.id);traverse(n.id);}}
  const result=new Map(),weights=new Map();
  function weight(id){if(weights.has(id))return weights.get(id);const w=Math.max(1,(children.get(id)||[]).reduce((sum,c)=>sum+weight(c),0));weights.set(id,w);return w;}
  const tau=Math.PI*2;
  function radius(depth){return depth===1?85:depth===2?220:220+(depth-2)*130;}
  function fan(ids,start,span,depth){
    if(!ids.length)return;
    const weighted=ids.map(id=>Math.pow(weight(id),.38)+1.2);
    const total=weighted.reduce((a,b)=>a+b,0);
    let cursor=start;
    for(let i=0;i<ids.length;i++){
      const id=ids[i],sector=span*weighted[i]/total;
      const seed=constellationSeed(id), seed2=constellationSeed(id+':depth');
      const singleWorkspace=depth===1&&ids.length===1&&span>tau-.2;
      const angle=singleWorkspace?Math.PI*.17:cursor+sector/2+(seed-.5)*Math.min(.23,sector*.24);
      const r=radius(depth)*(singleWorkspace?1:.83+seed*.32);
      const z=singleWorkspace?-36:(seed2-.5)*Math.min(190,r*.7);
      result.set(id,{x:Math.cos(angle)*r,y:Math.sin(angle)*r,z,depth,angle});
      const next=children.get(id)||[];
      // Keep a full-circle fan for a single top-level workspace.
      const full=ids.length===1&&span>tau-.2;
      fan(next,full?start:cursor+sector*.045,full?span:sector*.91,depth+1);
      cursor+=sector;
    }
  }
  if(root){
    result.set(root.id,{x:0,y:0,z:0,depth:0,angle:0});
    const top=children.get(root.id)||[];
    if(forest.length){
      // Unattached visible results are arranged in their own sector, but never
      // receive fabricated relationship lines.
      const span=top.length?tau*.77:0;
      fan(top,-Math.PI/2-span/2,span,1);
      fan(forest,-Math.PI/2+span/2,tau-span,1);
    }else fan(top,-Math.PI*.98,tau,1);
  }else fan(forest,-Math.PI/2,tau,1);
  return {positions:result,parents,rootId:root?.id||null};
}
function prepareConstellation(items) {
  constellationVisibleCount=items.length;
  if(!constellationEnabled) return;
  const key=JSON.stringify([graphRevision,galaxyCenter?.id,neighborhoodOnly,items.map(n=>n.id).sort()]);
  if(key===constellationKey) return;
  constellationKey=key;
  const layout=!neighborhoodOnly?galaxyLayout(items,galaxyCenter?.id||null,edges):buildConstellationLayout(items,edges);
  constellationLayout=layout.positions;constellationParents=layout.parents;constellationRootId=layout.rootId;
  for(const id of constellationPose.keys())if(!constellationLayout.has(id))constellationPose.delete(id);
}
function constellationPosition(n) {
  return constellationEnabled && !n._atlasProjected ? (constellationPose.get(n.id)||constellationLayout.get(n.id)||n) : n;
}
function projectConstellationPoint(p,yaw,stretch,pitch=constellationPitch){
  const z=p.z||0,c=Math.cos(yaw),s=Math.sin(yaw);
  const x=p.x*c+z*s,depth=-p.x*s+z*c;
  const y=p.y*Math.cos(pitch)-depth*Math.sin(pitch),d=p.y*Math.sin(pitch)+depth*Math.cos(pitch);
  const k=780/Math.max(400,780-d);
  return {x:x*k*stretch,y:y*k,depth:d,perspective:k};
}
function galaxyStepSpring(p,dt,targetX=0,targetY=0){
  p.vx+=(targetX-p.x)*36*dt;p.vy+=(targetY-p.y)*36*dt;
  const damp=Math.exp(-7*dt);p.vx*=damp;p.vy*=damp;
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(Math.hypot(p.x,p.y,p.vx,p.vy)<.08)p.x=p.y=p.vx=p.vy=0;
  return p;
}
function updateConstellationPose(now,items){
  const dt=constellationTick?Math.min(.04,Math.max(0,(now-constellationTick)/1000)):0;
  constellationTick=now;
  const moving=constellationMotion();
  const near=constellationPointer&&[...constellationScreenNodes.values()].some(p=>Math.hypot(p.x-constellationPointer.x,p.y-constellationPointer.y)<36);
  if(galaxyFlight){
    const f=galaxyFlight,t=Math.min(1,(now-f.start)/f.duration),e=1-Math.pow(1-t,3);
    state.scale=f.from.scale+(f.target.scale-f.from.scale)*e;
    state.offsetX=f.from.x+(f.target.x-f.from.x)*e;state.offsetY=f.from.y+(f.target.y-f.from.y)*e;
    if(t>=1){galaxyFlight=null;updateZoom();}
  }
  if(moving&&!galaxyDrag){
    const inertial=Math.hypot(galaxyVelocity.yaw,galaxyVelocity.pitch)>.01;
    if(inertial){constellationYaw+=galaxyVelocity.yaw*dt;constellationPitch+=galaxyVelocity.pitch*dt;const f=Math.exp(-2.9*dt);galaxyVelocity.yaw*=f;galaxyVelocity.pitch*=f;}
    else if(!near&&!state.hovered&&!state.selected&&!state.animation&&!galaxyFlight)constellationYaw+=dt*(constellationStyle()==='pulse'?.24:.13);
  }else if(!moving&&!galaxyDrag){galaxyVelocity={yaw:0,pitch:0};}
  constellationPitch=Math.max(-1.48,Math.min(1.48,constellationPitch));
  const poses=new Map(),scale=Math.max(.035,state.scale);
  const grabbed=galaxyDrag?.mode==='grab'?galaxyDrag.id:null;
  const linked=new Set(grabbed?edges.filter(e=>e.a===grabbed||e.b===grabbed).map(e=>e.a===grabbed?e.b:e.a):[]);
  const anchor=grabbed?galaxySprings.get(grabbed):null;
  for(const node of items){
    const p=constellationLayout.get(node.id);if(!p)continue;
    const v=projectConstellationPoint(p,constellationYaw,constellationStretch);
    let spring=galaxySprings.get(node.id);
    if(!spring){spring={x:0,y:0,vx:0,vy:0};galaxySprings.set(node.id,spring);}
    if(node.id!==grabbed){
      if(!moving){spring.x=spring.y=spring.vx=spring.vy=0;}
      else galaxyStepSpring(spring,dt,linked.has(node.id)&&node.id!==constellationRootId?(anchor?.x||0)*.17:0,linked.has(node.id)&&node.id!==constellationRootId?(anchor?.y||0)*.17:0);
    }
    poses.set(node.id,{...v,x:v.x+spring.x/scale,y:v.y+spring.y/scale});
  }
  constellationPose=poses;
}
function constellationProjected(n) {
  return {...n,...constellationPosition(n),_atlasProjected:true};
}
function constellationPath(a,b,style) {
  ctx.moveTo(a.x,a.y);
  if(style==='fluid') {
    const dx=b.x-a.x,dy=b.y-a.y;
    ctx.quadraticCurveTo((a.x+b.x)/2-dy*.15,(a.y+b.y)/2+dx*.15,b.x,b.y);
  } else ctx.lineTo(b.x,b.y);
}
function constellationViewport() {
  const rect=canvas.getBoundingClientRect();
  const nav=navigation.getBoundingClientRect();
  const toolbar=document.querySelector('.graph-toolbar').getBoundingClientRect();
  const footer=document.querySelector('.graph-footer').getBoundingClientRect();
  let top=Math.max(16,nav.bottom-rect.top+14,toolbar.bottom-rect.top+14);
  let bottom=Math.min(height-58,footer.top-rect.top-14);
  let right=width-12;
  const controls=document.querySelector('.atlas-map-controls');
  if(controls&&controls.getClientRects().length){
    const r=controls.getBoundingClientRect();
    if(r.bottom>rect.top+top&&r.top<rect.top+bottom){
      if(width<600)top=Math.max(top,r.bottom-rect.top+12);
      else right=Math.min(right,r.left-rect.left-12);
    }
  }
  const inspector=document.querySelector('#inspector');
  if(inspector?.classList.contains('open')&&width>=600){
    const r=inspector.getBoundingClientRect();
    right=Math.min(right,r.left-rect.left-12);
  }
  top=Math.min(top,height*.72);
  bottom=Math.max(top+20,bottom);
  right=Math.max(80,right);
  return {left:12,top,right,bottom};
}
function constellationInside(x,y){
  const b=constellationBounds;
  return !b||(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
}
function constellationLabel(node){
  const title=String(node.title||'').trim();
  if(title&& !/^[-–—]+$/.test(title))return title;
  const summary=String(node.summary||'').trim();
  return summary && !/^[-–—]+$/.test(summary)?summary:({todo:'Task',note:'Note',calendar_event:'Event',file:'File'}[node.type]||'Untitled item');
}
function drawConstellationBackdrop() {
  // No independent particle graph. The real My Field node draws its own halo.
}

function worldToScreen(n) {
  n=constellationPosition(n);
  return {
    x: width / 2 + state.offsetX + n.x * state.scale,
    y: height / 2 + state.offsetY + n.y * state.scale
  };
}

function screenToWorld(x,y) {
  return {
    x: (x - width / 2 - state.offsetX) / state.scale,
    y: (y - height / 2 - state.offsetY) / state.scale
  };
}

function nodeRadius(node) {
  const lodScale = state.scale < .8 ? .82 : state.scale > 1.6 ? 1.06 : 1;
  if (node.type === 'collection') return 9.2 * lodScale;
  if (node.type === 'project') return 9 * lodScale;
  if (node.type === 'ravin_conversation') return 6 * lodScale;
  if (node.type === 'person') return 5.4 * lodScale;
  return 4.6 * lodScale;
}

function selectedNeighborhood() {
  const ids=new Set();const focusId=state.selected||state.hovered;if(!focusId)return ids;
  ids.add(focusId);let frontier=new Set([focusId]);
  for(let depth=0;depth<(neighborhoodOnly?focusDepth:1);depth++){
    const next=new Set();for(const edge of edges){if(frontier.has(edge.a)&&!ids.has(edge.b))next.add(edge.b);if(frontier.has(edge.b)&&!ids.has(edge.a))next.add(edge.a);}
    for(const id of next)ids.add(id);frontier=next;
  }
  return ids;
}

function isSemanticEdge(edge) {
  return edge.type === 'context' || edge.type === 'cross-project' || edge.type === 'semantic_related';
}

function shouldDrawEdge(edge, visibleCount, focusId) {
  const selectedEdge = Boolean(focusId && (edge.a === focusId || edge.b === focusId));
  if (selectedEdge) return true;
  if (focusId && visibleCount > 32) return false;
  if (visibleCount > 180) return edge.type === 'contains' && edge.strength >= .9;
  if (visibleCount > 90) return edge.type === 'contains' ? edge.strength >= .74 : edge.strength >= .88;
  if (state.scale < .72) return edge.type === 'contains' && edge.strength >= .84;
  return true;
}

function labelPriority(node, neighborhood) {
  if (state.selected === node.id) return 10000;
  if(constellationEnabled&&node.id===constellationRootId)return 9800;
  if (state.hovered === node.id) return 9000;
  let score = 0;
  if (node.type === 'collection' || node.type === 'project') score += 2000;
  if (state.query) score += 1600;
  if (neighborhood.has(node.id)) score += 1200;
  score += Number(node.recent || 0) * 45;
  if (node.virtualCount) score += Math.min(500, Number(node.virtualCount) * 3);
  return score;
}

function labelBox(node) {
  const p = worldToScreen(node);
  const hub = node.type === 'project' || node.type === 'collection';
  const label = truncateCanvasLabel(constellationEnabled?constellationLabel(node):node.title, hub ? 28 : 24);
  const estimatedWidth = Math.min(hub ? 176 : 142, Math.max(34, label.length * (hub ? 6 : 5.1)));
  const r = nodeRadius(node);
  const y = p.y + r + 12;
  return { left: p.x - estimatedWidth / 2 - 4, right: p.x + estimatedWidth / 2 + 4, top: y - 7, bottom: y + 7 };
}

function boxesOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function computeLabelIds(currentlyVisible, neighborhood) {
  const maxLabels = constellationEnabled?Math.min(36,currentlyVisible.length):state.query ? 34 : state.scale < .78 ? 8 : state.scale < 1.12 ? 14 : state.scale < 1.55 ? 22 : 32;
  const candidates = currentlyVisible
    .filter(node =>
      state.selected === node.id
      || state.hovered === node.id
      || node.type === 'collection'
      || node.type === 'project'
      || state.query
      || (constellationEnabled && currentlyVisible.length<=32)
      || (state.selected && neighborhood.has(node.id))
      || (state.scale > 1.3 && node.recent >= 8)
    )
    .sort((a, b) => labelPriority(b, neighborhood) - labelPriority(a, neighborhood));
  const accepted = new Set();
  const boxes = [];
  for (const node of candidates) {
    if (accepted.size >= maxLabels && state.selected !== node.id && state.hovered !== node.id) break;
    const box = labelBox(node);
    const forced = state.selected === node.id || state.hovered === node.id;
    if (!forced && boxes.some(existing => boxesOverlap(existing, box))) continue;
    accepted.add(node.id);
    boxes.push(box);
  }
  return accepted;
}

// A readable list and focused neighborhood accompany the spatial view.
const graphList = document.createElement('section');
graphList.className = 'atlas-node-list'; graphList.hidden = true; graphList.setAttribute('aria-label','Atlas knowledge list');
canvas.after(graphList);
let listMode = false; let neighborhoodOnly = false; let listPage = 0; let focusDepth = 1; let listSignature = "";
const navigation = document.createElement('div'); navigation.className='atlas-view-switch';
navigation.innerHTML = '<button type="button" aria-pressed="true" data-map-mode="constellation">Constellation</button><button type="button" aria-pressed="false" data-map-mode="graph">Map</button><button type="button" aria-pressed="false" data-map-mode="list">List</button><button type="button" id="atlas-neighborhood" aria-pressed="false">Focus connections</button><label class="atlas-focus-depth">Depth<select id="atlas-depth" aria-label="Connection depth"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label><button type="button" id="atlas-back">Clear selection</button>';
document.querySelector('.graph-toolbar').after(navigation);
document.querySelector('.graph-shell').classList.add('atlas-constellation');
const galaxyBar=document.createElement('div');galaxyBar.className='atlas-galaxy-bar';
galaxyBar.innerHTML='<button type="button" aria-label="Back to parent cluster" data-galaxy-back>‹ Back</button><span data-galaxy-crumb aria-live="polite"></span><span class="atlas-galaxy-pager" hidden><button type="button" data-galaxy-prev aria-label="Previous items">‹</button><span data-galaxy-page></span><button type="button" data-galaxy-next aria-label="Next items">›</button></span>';
navigation.append(galaxyBar);
const galaxyBack=galaxyBar.querySelector('[data-galaxy-back]'),galaxyCrumb=galaxyBar.querySelector('[data-galaxy-crumb]'),galaxyPager=galaxyBar.querySelector('.atlas-galaxy-pager'),galaxyPrev=galaxyBar.querySelector('[data-galaxy-prev]'),galaxyNext=galaxyBar.querySelector('[data-galaxy-next]'),galaxyPageLabel=galaxyBar.querySelector('[data-galaxy-page]');
galaxyBack.onclick=galaxyGoBack;
for(const [button,delta] of [[galaxyPrev,-1],[galaxyNext,1]])button.onclick=()=>{galaxyPage+=delta;galaxyClearInspector();galaxySprings.clear();galaxyFlight=null;constellationKey='';updateStats();fitGraph();};
function renderKnowledgeList() {
  if (!listMode) return;
  const query=state.query.toLowerCase();
  // List view deliberately includes children collapsed in the spatial map.
  const matches=nodes.filter(n=>state.filters.has(n.type)&&(!query||`${n.title} ${n.summary||''} ${n.cluster||''}`.toLowerCase().includes(query))&&(state.view!=='projects'||['project','collection'].includes(n.type))&&(state.view!=='recent'||n.recent>=8));
  const pageSize=60;listPage=Math.min(listPage,Math.max(0,Math.ceil(matches.length/pageSize)-1));
  const signature=JSON.stringify([graphRevision,state.query,state.view,[...state.filters],state.selected,listPage,neighborhoodOnly,focusDepth]);
  if(signature===listSignature)return;listSignature=signature;
  graphList.replaceChildren();
  const summary=document.createElement('p');summary.textContent=`${matches.length} items · page ${listPage+1} of ${Math.max(1,Math.ceil(matches.length/pageSize))}`;graphList.append(summary);
  for(const node of matches.slice(listPage*pageSize,(listPage+1)*pageSize)) {
    const button=document.createElement('button');button.type='button';button.className='atlas-list-item';button.setAttribute('aria-pressed',String(state.selected===node.id));
    const title=document.createElement('strong');title.textContent=node.title;const meta=document.createElement('span');meta.textContent=`${labels[node.type]||node.type} · ${node.cluster||'Unsorted'}`;const detail=document.createElement('small');detail.textContent=(node.summary||'').slice(0,180);button.append(title,meta,detail);button.onclick=()=>selectNode(node.id);graphList.append(button);
  }
  if(!matches.length){const p=document.createElement('p');p.textContent='No items match these filters.';graphList.append(p);}
  const pager=document.createElement('div');pager.className='atlas-list-pagination';
  for(const [text,delta] of [['Previous',-1],['Next',1]]) {const b=document.createElement('button');b.textContent=text;b.disabled=delta<0?listPage===0:(listPage+1)*pageSize>=matches.length;b.onclick=()=>{listPage+=delta;renderKnowledgeList();graphList.scrollTop=0;};pager.append(b);}graphList.append(pager);
}
navigation.querySelectorAll('[data-map-mode]').forEach(button=>button.onclick=()=>{listMode=button.dataset.mapMode==='list';constellationEnabled=button.dataset.mapMode==='constellation';canvas.hidden=listMode;graphList.hidden=!listMode;document.querySelector('.graph-shell').classList.toggle('atlas-constellation',constellationEnabled);navigation.querySelectorAll('[data-map-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));hideHoverCard();renderKnowledgeList();galaxyNavigationUI();if(!listMode)fitGraph();else scheduleConstellationFrame();});
navigation.querySelector('#atlas-neighborhood').onclick=event=>{neighborhoodOnly=!neighborhoodOnly;event.currentTarget.setAttribute('aria-pressed',String(neighborhoodOnly));fitGraph();};
navigation.querySelector('#atlas-back').onclick=()=>{neighborhoodOnly=false;navigation.querySelector('#atlas-neighborhood').setAttribute('aria-pressed','false');selectNode(null);};
navigation.querySelector('#atlas-depth').onchange=event=>{focusDepth=Number(event.target.value);if(state.selected){neighborhoodOnly=true;navigation.querySelector('#atlas-neighborhood').setAttribute('aria-pressed','true');fitGraph();}};
canvas.tabIndex=0;canvas.dataset.arrowEscapeLocal='true';canvas.setAttribute('aria-label','Knowledge map. Arrow keys pan, plus and minus zoom, Home fits, Escape clears selection.');canvas.style.touchAction='none';
const touchPoints=new Map();let touchDistance=0;let touchCenter=null;let multiTouch=false;
canvas.addEventListener('pointerdown',event=>{if(constellationEnabled||event.pointerType==='mouse')return;event.preventDefault();canvas.setPointerCapture(event.pointerId);touchPoints.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});if(touchPoints.size>1)multiTouch=true;touchDistance=0;touchCenter=null;});
canvas.addEventListener('pointermove',event=>{
  if(constellationEnabled||!touchPoints.has(event.pointerId))return;const previous=touchPoints.get(event.pointerId);touchPoints.set(event.pointerId,{...previous,x:event.clientX,y:event.clientY});const points=[...touchPoints.values()];
  if(points.length===1){state.offsetX+=event.clientX-previous.x;state.offsetY+=event.clientY-previous.y;render();return;}
  const rect=canvas.getBoundingClientRect();const distance=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);const center={x:(points[0].x+points[1].x)/2-rect.left,y:(points[0].y+points[1].y)/2-rect.top};
  if(touchDistance&&touchCenter){const before=screenToWorld(touchCenter.x,touchCenter.y);state.scale=Math.max(.1,Math.min(4,state.scale*distance/touchDistance));state.offsetX=center.x-width/2-before.x*state.scale;state.offsetY=center.y-height/2-before.y*state.scale;updateZoom();render();}touchDistance=distance;touchCenter=center;
});
const endTouch=event=>{if(constellationEnabled)return;const p=touchPoints.get(event.pointerId);if(p&&!multiTouch&&touchPoints.size===1&&Math.hypot(p.x-p.startX,p.y-p.startY)<8){const r=canvas.getBoundingClientRect();const hit=hitTest(p.x-r.left,p.y-r.top);if(hit)selectNode(hit.id);}touchPoints.delete(event.pointerId);if(!touchPoints.size)multiTouch=false;touchDistance=0;touchCenter=null;};
canvas.addEventListener('pointerup',endTouch);canvas.addEventListener('pointercancel',event=>{touchPoints.delete(event.pointerId);if(!touchPoints.size)multiTouch=false;touchDistance=0;touchCenter=null;});
canvas.addEventListener('keydown',event=>{if(event.key==='Escape'){if(constellationEnabled&&galaxyPath.length&&!state.selected)galaxyGoBack();else selectNode(null);return;}const delta=event.shiftKey?80:35;if(event.key==='ArrowLeft')state.offsetX+=delta;else if(event.key==='ArrowRight')state.offsetX-=delta;else if(event.key==='ArrowUp')state.offsetY+=delta;else if(event.key==='ArrowDown')state.offsetY-=delta;else if(event.key==='+'||event.key==='=')state.scale=Math.min(4,state.scale*1.15);else if(event.key==='-')state.scale=Math.max(.1,state.scale/1.15);else if(event.key==='Home'){fitGraph();return;}else return;event.preventDefault();updateZoom();render();});

function render(now = performance.now()) {
  ctx.clearRect(0,0,width,height);
  const visibilityContext = buildVisibilityContext();
  let currentlyVisible = visibleNodes(visibilityContext);
  if(neighborhoodOnly&&state.selected){const scope=selectedNeighborhood();currentlyVisible=currentlyVisible.filter(n=>scope.has(n.id));}
  prepareConstellation(currentlyVisible);
  if(constellationEnabled){
    galaxyNavigationUI();
    constellationBounds=constellationViewport();
    updateConstellationPose(now,currentlyVisible);
    const b=constellationBounds;ctx.save();ctx.beginPath();ctx.rect(b.left,b.top,Math.max(0,b.right-b.left),Math.max(0,b.bottom-b.top));ctx.clip();
  }else drawBackdrop();
  renderKnowledgeList();
  const visible = new Set(currentlyVisible.map(n => n.id));
  const colors = graphTheme();
  const neighborhood = selectedNeighborhood();
  const focusId = state.selected || state.hovered;
  const labelIds = computeLabelIds(currentlyVisible, neighborhood);
  if(constellationEnabled)constellationScreenNodes=new Map();

  for (const edge of edges) {
    if (!visible.has(edge.a) || !visible.has(edge.b)) continue;
    if (!shouldDrawEdge(edge, currentlyVisible.length, focusId)) continue;
    const sourceNode=getNode(edge.a),targetNode=getNode(edge.b);if(!sourceNode||!targetNode)continue;
    const aState = animatedNodeState(sourceNode, now);
    const bState = animatedNodeState(targetNode, now);
    const edgeProgress = animatedEdgeProgress(edge, now);
    if (edgeProgress <= 0 || aState.alpha <= 0 || bState.alpha <= 0) continue;
    const a = worldToScreen(aState);
    const bFull = worldToScreen(bState);
    const b = { x: a.x + (bFull.x - a.x) * edgeProgress, y: a.y + (bFull.y - a.y) * edgeProgress };
    const selectedEdge = Boolean(focusId && (edge.a === focusId || edge.b === focusId));
    const dimmed = Boolean(focusId && !selectedEdge);
    const treeEdge=constellationParents.get(edge.b)===edge.a;
    if(constellationEnabled&&!treeEdge&&!selectedEdge&&neighborhoodOnly)continue;
    ctx.beginPath();
    const style=constellationEnabled?constellationStyle():'core';
    constellationPath(a,b,style);
    ctx.lineWidth = selectedEdge ? (constellationEnabled?2:1.4) : .65;
    ctx.setLineDash(isSemanticEdge(edge)?[4,5]:style==='technical'?[1,4]:style==='quiet'?[3,5]:style==='pulse'&&!selectedEdge?[9,5]:[]);
    const opacity = (selectedEdge ? .6 : dimmed ? .035 : .09 + edge.strength * .08) * edgeProgress;
    if(constellationEnabled){ctx.strokeStyle=selectedEdge?constellationPalette().primary:constellationPalette().secondary;ctx.globalAlpha=selectedEdge?.9:dimmed?.10:Math.max(.23,Math.min(.60,((aState.perspective||1)+(bState.perspective||1))*.22));}else ctx.strokeStyle = selectedEdge ? colors.edgeSelected : `rgba(${colors.edge[0]},${colors.edge[1]},${colors.edge[2]},${opacity})`;
    ctx.stroke();
    ctx.setLineDash([]);
    if(constellationEnabled&&selectedEdge&&constellationMotion()&&style!=='technical'){
      const t=(now/1700)%1,dx=b.x-a.x,dy=b.y-a.y;
      const bend=style==='fluid'? .3*t*(1-t):0;
      ctx.fillStyle=constellationPalette().primary;ctx.globalAlpha=.85;
      ctx.beginPath();ctx.arc(a.x+dx*t-dy*bend,a.y+dy*t+dx*bend,2,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  const drawOrder=constellationEnabled?currentlyVisible.slice().sort((a,b)=>(constellationPosition(a).depth||0)-(constellationPosition(b).depth||0)):currentlyVisible;
  for (const node of drawOrder) {
    const visual = animatedNodeState(node, now);
    if (visual.alpha <= 0) continue;
    if(constellationEnabled)constellationScreenNodes.set(node.id,{...worldToScreen(visual),alpha:visual.alpha});
    drawNode(node, constellationEnabled&&!state.selected||!(state.selected || state.hovered) || neighborhood.has(node.id), visual, labelIds.has(node.id), visibilityContext);
  }

  if(constellationEnabled)ctx.restore();
  if (state.animation) {
    const elapsed = now - state.animation.start;
    if (elapsed < state.animation.duration + 180) {
      cancelAnimationFrame(state.animationFrame);
      state.animationFrame = requestAnimationFrame(render);
    } else {
      state.animation = null;
      state.animationFrame = 0;
    }
  }
  scheduleConstellationFrame();
}

function easeOutCubic(value) {
  const t = Math.max(0, Math.min(1, value));
  return 1 - Math.pow(1 - t, 3);
}

function animatedNodeState(node, now) {
  if(node&&constellationEnabled) node=constellationProjected(node);
  if (!state.animation || !node) return { ...node, alpha: 1, scaleFactor: 1 };
  const entry = state.animation.nodes?.[node.id];
  if (!entry) return { ...node, alpha: 1, scaleFactor: 1 };

  const elapsed = now - state.animation.start - (entry.delay ?? 0);
  const progress = easeOutCubic(elapsed / Math.max(1, entry.duration ?? 520));
  const originalFrom = entry.fromId ? getNode(entry.fromId) : null;
  const from = originalFrom&&constellationEnabled?constellationProjected(originalFrom):originalFrom;
  const fromX = from?.x ?? node.x;
  const fromY = from?.y ?? node.y;

  return {
    ...node,
    x: fromX + (node.x - fromX) * progress,
    y: fromY + (node.y - fromY) * progress,
    alpha: progress,
    scaleFactor: .35 + progress * .65
  };
}

function animatedEdgeProgress(edge, now) {
  if (!state.animation) return 1;
  const entry = state.animation.edges?.[edge.id];
  if (!entry) {
    const a = state.animation.nodes?.[edge.a];
    const b = state.animation.nodes?.[edge.b];
    if (!a && !b) return 1;
    const fallback = b || a;
    const elapsed = now - state.animation.start - (fallback?.delay ?? 0);
    return easeOutCubic(elapsed / Math.max(1, fallback?.duration ?? 520));
  }
  const elapsed = now - state.animation.start - (entry.delay ?? 0);
  return easeOutCubic(elapsed / Math.max(1, entry.duration ?? 520));
}

function startRevealAnimation(plan = {}) {
  cancelAnimationFrame(state.animationFrame);
  if (document.documentElement.dataset.arrowMotion === 'reduce' ||
      (!document.documentElement.dataset.arrowMotion && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    state.animation = null;
    state.animationFrame = 0;
    render();
    return;
  }
  state.animation = {
    start: performance.now(),
    duration: Math.max(500, plan.duration ?? 2200),
    nodes: plan.nodes ?? {},
    edges: plan.edges ?? {},
    mode: plan.mode ?? 'reveal'
  };
  state.animationFrame = requestAnimationFrame(render);
}

function stopRevealAnimation() {
  cancelAnimationFrame(state.animationFrame);
  state.animationFrame = 0;
  state.animation = null;
  render();
}

function drawBackdrop() {
  const step = 42 * Math.max(.65, state.scale);
  const ox = ((width/2 + state.offsetX) % step + step) % step;
  const oy = ((height/2 + state.offsetY) % step + step) % step;
  ctx.fillStyle = graphTheme().grid;
  for (let x=ox; x<width; x+=step) for (let y=oy; y<height; y+=step) {
    ctx.beginPath();
    ctx.arc(x,y,.6,0,Math.PI*2);
    ctx.fill();
  }
}

const previewImageCache = new Map();

function drawNode(node, inFocus = true, visual = node, showLabel = false, visibilityContext = null) {
  const p = worldToScreen(visual);
  const rootNode=constellationEnabled&&node.id===constellationRootId;
  const r = (rootNode?16:nodeRadius(node)) * (constellationEnabled?Math.max(.72,Math.min(1.3,visual.perspective||1)):Math.max(.8, Math.min(1.18,state.scale))) * (visual.scaleFactor ?? 1);
  const childCount = visibilityContext?.childrenByParent.get(node.id)?.length || 0;
  const selected = state.selected === node.id;
  const hovered = state.hovered === node.id;
  const project = (node.type === 'project' || node.type === 'collection');
  const colors = graphTheme();
  const nodeColor = constellationEnabled?(project?constellationPalette().primary:constellationPalette().secondary):palette()[node.type] || (isDarkTheme() ? '#bdbdc4' : '#55555c');
  const focusAlpha = selected ? 1 : !inFocus ? .19 : project ? .98 : hovered ? 1 : constellationEnabled?Math.max(.55,Math.min(.98,(visual.perspective||1)*.82)):.86;
  const alpha = focusAlpha * (visual.alpha ?? 1);

  if (selected || hovered || (state.scale > 1.35 && node.recent >= 9)) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + (selected ? 9 : 6), 0, Math.PI * 2);
    ctx.fillStyle = nodeColor;
    ctx.globalAlpha = alpha * (selected ? .065 : .026);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  if(rootNode){
    ctx.strokeStyle=constellationPalette().primary;
    ctx.lineWidth=.8;
    for(const halo of [r+6,r+13]){ctx.globalAlpha=alpha*.34;ctx.beginPath();ctx.arc(p.x,p.y,halo,0,Math.PI*2);ctx.stroke();}
    ctx.globalAlpha=alpha;
  }
  drawNodeCore(node, p, r + (hovered ? 1.2 : 0), selected ? (constellationEnabled?constellationPalette().primary:colors.selectedNode) : nodeColor);

  ctx.beginPath();
  ctx.arc(p.x,p.y,r + (selected ? 3.4 : hovered ? 3 : 2.2),0,Math.PI*2);
  ctx.strokeStyle = constellationEnabled&&(selected||hovered)?constellationPalette().contrast:selected ? colors.ringSelected : colors.ring;
  ctx.lineWidth = selected ? 1.05 : .7;
  ctx.stroke();

  if (node.type === 'todo' && (selected || hovered || state.scale > 1.25)) {
    ctx.beginPath();
    ctx.arc(
      p.x,
      p.y,
      r + 4.2,
      -Math.PI / 2,
      node.completed ? Math.PI * 1.5 : Math.PI * .86
    );
    ctx.strokeStyle = nodeColor;
    ctx.globalAlpha = node.completed ? .26 : .5;
    ctx.lineWidth = .8;
    ctx.stroke();
    ctx.globalAlpha = alpha;
  }

  if (node.type === 'calendar_event') {
    for (const angle of [-Math.PI / 2, 0]) {
      ctx.beginPath();
      ctx.moveTo(p.x + Math.cos(angle) * (r + 4), p.y + Math.sin(angle) * (r + 4));
      ctx.lineTo(p.x + Math.cos(angle) * (r + 7), p.y + Math.sin(angle) * (r + 7));
      ctx.strokeStyle = nodeColor;
      ctx.lineWidth = .9;
      ctx.stroke();
    }
  }

  if (node.ai && (selected || hovered || state.scale > 1.35)) {
    const orbitAngle = stableAngle(node.id);
    const ox = p.x + Math.cos(orbitAngle) * (r + 6.2);
    const oy = p.y + Math.sin(orbitAngle) * (r + 6.2);
    ctx.beginPath();
    ctx.arc(ox, oy, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = palette().ravin_conversation;
    ctx.globalAlpha = .58 * alpha;
    ctx.fill();
  }

  ctx.restore();

  if (childCount > LARGE_GROUP_THRESHOLD) {
    drawGroupCountBadge(p, r, childCount, state.expandedGroups.has(node.id), alpha);
  }

  const shouldPreview =
    state.scale > 1.92 &&
    (selected || hovered || (node.recent >= 9 && ['note','file'].includes(node.type)));
  if (shouldPreview && !project) {
    drawClosePreview(node, p, alpha);
    return;
  }

  if (showLabel && inFocus) {
    const label = truncateCanvasLabel(constellationEnabled?constellationLabel(node):node.title, project ? 28 : 24);
    ctx.font = rootNode?graphFont(700,13,'display'):project ? graphFont(600,11,'display') : graphFont(500,constellationEnabled?10:9);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = selected || hovered || rootNode ? colors.activeLabel : project ? colors.hubLabel : constellationEnabled?colors.hubLabel:colors.label;
    ctx.globalAlpha = alpha;

    let labelX = p.x;
    let labelY = p.y + r + 12;
    if (p.x < 105) {
      ctx.textAlign = 'left';
      labelX = p.x + r + 9;
      labelY = p.y;
    } else if (p.x > width - 105) {
      ctx.textAlign = 'right';
      labelX = p.x - r - 9;
      labelY = p.y;
    } else {
      ctx.textAlign = 'center';
    }
    ctx.fillText(label, labelX, labelY);
    ctx.globalAlpha = 1;
  }
}

function drawGroupCountBadge(p, r, count, expanded, alpha) {
  const text = count > 999 ? '999+' : String(count);
  const dark = isDarkTheme();
  const badgeX = p.x + r + 7;
  const badgeY = p.y - r - 6;
  const badgeWidth = Math.max(18, 9 + text.length * 5.2);
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha * (expanded ? .94 : .78));
  roundedRect(ctx, badgeX - badgeWidth / 2, badgeY - 7, badgeWidth, 14, 7);
  ctx.fillStyle = dark ? 'rgba(16,16,18,.94)' : 'rgba(250,250,251,.96)';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.12)';
  ctx.lineWidth = .7;
  ctx.stroke();
  ctx.fillStyle = dark ? '#d4d4d8' : '#35353a';
  ctx.font = graphFont(700,7);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, badgeX, badgeY + .5);
  ctx.restore();
}

function drawNodeCore(node, p, r, fillStyle) {
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  if (node.type === 'file') {
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const angle = -Math.PI / 2 + i * (Math.PI * 2 / sides);
      const x = p.x + Math.cos(angle) * r;
      const y = p.y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else {
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function stableAngle(value) {
  let hash = 0;
  for (let i = 0; i < String(value).length; i++) hash = ((hash << 5) - hash + String(value).charCodeAt(i)) | 0;
  return (Math.abs(hash) % 628) / 100;
}

function drawClosePreview(node, p, alpha) {
  const cardWidth = node.contentKind === 'image' ? 88 : 104;
  const cardHeight = node.contentKind === 'image' ? 62 : 48;
  const x = p.x - cardWidth / 2;
  const y = p.y - cardHeight / 2;
  const dark = isDarkTheme();

  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha * .98);
  roundedRect(ctx, x, y, cardWidth, cardHeight, 7);
  ctx.fillStyle = dark ? 'rgba(7,7,8,.94)' : 'rgba(255,255,255,.96)';
  ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)';
  ctx.lineWidth = .8;
  ctx.stroke();

  if (node.contentKind === 'image' && node.previewUrl) {
    const image = previewImage(node.previewUrl);
    if (image?.complete && image.naturalWidth) {
      ctx.save();
      roundedRect(ctx, x + 3, y + 3, cardWidth - 6, cardHeight - 6, 5);
      ctx.clip();
      ctx.drawImage(image, x + 3, y + 3, cardWidth - 6, cardHeight - 6);
      ctx.restore();
      ctx.restore();
      return;
    }
  }

  ctx.fillStyle = dark ? '#f2f2f3' : '#171719';
  ctx.font = graphFont(600,8.5,'display');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(truncateCanvasLabel(node.title, 19), x + 8, y + 8);
  ctx.fillStyle = dark ? '#85858d' : '#707077';
  ctx.font = graphFont(500,7.5);
  const preview = truncateCanvasLabel(node.summary || node.extractedPreview || node.type, 30);
  ctx.fillText(preview, x + 8, y + 23);
  ctx.restore();
}

function previewImage(url) {
  if (!url) return null;
  if (previewImageCache.has(url)) return previewImageCache.get(url);
  const image = new Image();
  image.decoding = 'async';
  image.onload = () => render();
  image.src = url;
  previewImageCache.set(url, image);
  return image;
}

function roundedRect(context, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function truncateCanvasLabel(value, max) {
  if (!value || value.length <= max) return value || '';
  return value.slice(0, Math.max(1, max - 1)) + '…';
}

function hitTest(x,y) {
  if(constellationEnabled&&!constellationInside(x,y))return null;
  const scope=neighborhoodOnly&&state.selected?selectedNeighborhood():null;
  const visible = visibleNodes().filter(n=>!scope||scope.has(n.id)).slice().reverse();
  let nearest=null, best=Infinity;
  for (const node of visible) {
    const visual=animatedNodeState(node,performance.now());if(visual.alpha<.35)continue;
    const p = constellationEnabled?constellationScreenNodes.get(node.id):worldToScreen(visual);
    if(!p||(constellationEnabled&&p.alpha<.35))continue;
    const r = Math.max(15,(constellationEnabled&&node.id===constellationRootId?15:nodeRadius(node)) + 8);
    const distance=(x-p.x)**2+(y-p.y)**2;
    if(distance<=r*r&&distance<best){nearest=node;best=distance;}
  }
  return nearest;
}

function selectNode(id) {
  const previous = state.selected;
  state.selected = id;
  const inspector = document.querySelector('#inspector');

  if (!id) {
    state.expandedGroups.clear();
    inspector.classList.remove('open');
    inspector.innerHTML = `<div class="empty-state"><div class="empty-icon">✦</div><h2>Select a node</h2><p>Click anything in Atlas to inspect its source, relationships, and AI-access status.</p></div>`;
    if (previous) fitGraph(); else render();
    return;
  }

  const node = getNode(id);
  if (!node) return;

  const keepExpandedParent = Boolean(node.parentId && state.expandedGroups.has(node.parentId));
  if (!state.expandedGroups.has(id) && !keepExpandedParent) state.expandedGroups.clear();

  const visibilityContext = buildVisibilityContext();
  const contents = directChildren(id, visibilityContext)
    .sort((a, b) =>
      Number(b.recent || 0) - Number(a.recent || 0)
      || String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
      || String(a.title || '').localeCompare(String(b.title || ''))
    );
  const largeGroup = contents.length > LARGE_GROUP_THRESHOLD;
  const mapExpanded = state.expandedGroups.has(id);
  const externalUrl = safeExternalUrl(node.url || node.rawMetadata?.url);

  if (node.virtual && !largeGroup) {
    const childEdges = edges.filter(edge => edge.type === 'contains' && edge.a === id);
    const childNodes = {};
    const childEdgePlan = {};
    childEdges.forEach((edge, index) => {
      childNodes[edge.b] = { delay: 45 + index * 32, duration: 430, fromId: id };
      childEdgePlan[edge.id] = { delay: Math.max(20, index * 32), duration: 340 };
    });
    if (childEdges.length) {
      startRevealAnimation({
        mode: 'cluster-expand',
        duration: Math.max(700, childEdges.length * 32 + 560),
        nodes: childNodes,
        edges: childEdgePlan,
      });
    }
  }

  const relatedEdges = edges.filter(e => e.a === id || e.b === id).sort((a,b)=>b.strength-a.strength);
  const relationshipEdges = relatedEdges.filter(edge => !(edge.type === 'contains' && edge.a === id));
  const related = relationshipEdges
    .map(e => ({ edge:e, node:getNode(e.a === id ? e.b : e.a) }))
    .filter(x => x.node)
    .slice(0, 24);
  const contentPreview = contents.slice(0, INSPECTOR_CONTENT_LIMIT);

  inspector.classList.add('open');
  inspector.innerHTML = `
    <div class="inspector-head">
      <div class="node-type"><i class="dot" style="color:${palette()[node.type]};background:${palette()[node.type]}"></i>${labels[node.type] || node.type}</div>
      <button class="inspector-close" type="button" aria-label="Close inspector" title="Close">×</button>
    </div>
    <h2 class="node-title">${escapeHtml(node.title)}</h2>
    <p class="node-summary">${escapeHtml(node.summary)}</p>
    ${externalUrl ? `<a class="node-source-link" href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">Open source <span aria-hidden="true">↗</span></a>` : ''}

    <div class="inspector-section">
      <p class="section-label">CONTENT PREVIEW</p>
      ${renderNodePreview(node)}
    </div>

    ${contents.length ? `
      <div class="inspector-section">
        <div class="inspector-section-head">
          <p class="section-label">CONTENTS · ${contents.length}</p>
          ${largeGroup ? `<span class="section-note">${mapExpanded ? `showing ${Math.min(GROUP_PREVIEW_LIMIT, contents.length)} on map` : constellationEnabled ? `previewing ${Math.min(8,contents.length)} on map` : 'collapsed on map'}</span>` : ''}
        </div>
        <div class="related-list compact-content-list">
          ${contentPreview.map(child => `<button class="related-item" data-node="${child.id}"><strong>${escapeHtml(child.title)}</strong><span>${escapeHtml(labels[child.type] || child.type)} · ${escapeHtml(child.source || 'Atlas')}</span></button>`).join('')}
        </div>
        ${contents.length > INSPECTOR_CONTENT_LIMIT ? `<p class="content-overflow-note">+${contents.length - INSPECTOR_CONTENT_LIMIT} more items. Use search to jump directly to one.</p>` : ''}
        ${largeGroup ? `<button class="group-map-toggle" type="button" data-toggle-group="${node.id}">${mapExpanded ? (constellationEnabled?'Reduce map preview':'Hide map preview') : `Show ${Math.min(GROUP_PREVIEW_LIMIT, contents.length)} on map`}</button>` : ''}
      </div>
    ` : ''}

    <div class="inspector-section">
      <p class="section-label">METADATA</p>
      <div class="meta-grid">
        <div class="meta-card"><span>Source</span><strong>${escapeHtml(node.source)}</strong></div>
        <div class="meta-card"><span>Cluster</span><strong>${escapeHtml(node.cluster)}</strong></div>
        <div class="meta-card"><span>Freshness</span><strong>${node.recent >= 9 ? 'Very recent' : node.recent >= 7 ? 'Recent' : 'Older'}</strong></div>
        <div class="meta-card"><span>Node ID</span><strong>${escapeHtml(node.id)}</strong></div>
      </div>
    </div>

    <div class="inspector-section">
      <p class="section-label">AI ACCESS</p>
      <div class="permission-row"><span>RAVIN</span><span class="permission-pill">${node.ai ? 'Allowed' : 'Blocked'}</span></div>
      <div class="permission-row"><span>External AI</span><span class="permission-pill">User controlled</span></div>
    </div>

    ${node.custom ? `<div class="inspector-section"><p class="section-label">PROTOTYPE DATA</p><button class="delete-node" data-delete-node="${node.id}">Remove this local node</button></div>` : ''}

    ${relationshipEdges.length ? `
      <div class="inspector-section">
        <p class="section-label">RELATIONSHIPS · ${relationshipEdges.length}</p>
        <div class="related-list">
          ${related.map(({edge,node:r}) => `<button class="related-item" data-node="${r.id}"><strong>${escapeHtml(r.title)}</strong><span>${escapeHtml(edge.type)} · ${Math.round(edge.strength*100)}%</span></button>`).join('')}
        </div>
        ${relationshipEdges.length > related.length ? `<p class="content-overflow-note">+${relationshipEdges.length - related.length} more relationships hidden for clarity.</p>` : ''}
      </div>
    ` : ''}
  `;

  if (!previous) fitGraph();
  inspector.querySelector('.inspector-close')?.addEventListener('click', () => selectNode(null));
  inspector.querySelectorAll('[data-node]').forEach(btn => btn.addEventListener('click', () => selectNode(btn.dataset.node)));
  inspector.querySelector('[data-toggle-group]')?.addEventListener('click', () => {
    if (state.expandedGroups.has(id)) {
      state.expandedGroups.delete(id);
    } else {
      state.expandedGroups.clear();
      state.expandedGroups.add(id);
    }
    selectNode(id);
    if(constellationEnabled&&state.expandedGroups.has(id)){
      const children=directChildren(id);const plan={};
      children.filter(n=>isVisible(n)).forEach((n,i)=>{plan[n.id]={fromId:id,delay:i*25,duration:450};});
      startRevealAnimation({mode:'constellation-expand',duration:800,nodes:plan});
    }
    updateStats();fitGraph();
  });
  inspector.querySelectorAll('[data-delete-node]').forEach(btn => btn.addEventListener('click', () => {
    const idToDelete = btn.dataset.deleteNode;
    const index = nodes.findIndex(item => item.id === idToDelete && item.custom);
    if (index === -1) return;
    nodes.splice(index, 1); reindex();
    for (let i = edges.length - 1; i >= 0; i--) {
      if (edges[i].a === idToDelete || edges[i].b === idToDelete) edges.splice(i, 1);
    }
    saveCustomNodes();
    selectNode(null);
    setupFilterCounts();
    updateStats();
    render();
  }));
  render();
}

function renderNodePreview(node) {
  if (node.contentKind === 'image' && node.previewUrl) {
    return `<figure class="content-preview image-preview"><img src="${node.previewUrl}" alt="${escapeHtml(node.previewAlt || node.title)}" /><figcaption>${escapeHtml(node.fileName || node.title)} · ${escapeHtml(node.fileSize || 'Image')}</figcaption></figure>`;
  }

  if (node.contentKind === 'note_blocks' && Array.isArray(node.contentBlocks)) {
    return `<div class="content-preview note-preview">${node.contentBlocks.map(block => {
      const text = escapeHtml(String(block.text ?? ''));
      if (block.type === 'heading') return `<h3>${text}</h3>`;
      if (block.type === 'bullet') return `<p class="preview-bullet">• <span>${text}</span></p>`;
      if (block.type === 'todo') return `<p class="preview-todo"><span class="preview-check ${block.checked ? 'checked' : ''}">${block.checked ? '✓' : ''}</span><span class="${block.checked ? 'preview-done' : ''}">${text}</span></p>`;
      if (block.type === 'quote') return `<blockquote>${text}</blockquote>`;
      return `<p>${text}</p>`;
    }).join('')}</div>`;
  }

  if (node.contentKind === 'todo') {
    return `<div class="content-preview todo-preview"><div class="preview-check ${node.completed ? 'checked' : ''}">${node.completed ? '✓' : ''}</div><div><strong>${escapeHtml(node.title)}</strong><span>Due ${escapeHtml(node.dueOn || 'unscheduled')}</span></div></div>`;
  }

  if (node.contentKind === 'calendar_event') {
    return `<div class="content-preview calendar-preview"><strong>${escapeHtml(node.eventDate || '')}${node.eventTime ? ' · ' + escapeHtml(node.eventTime) : ''}</strong><p>${escapeHtml(node.eventDetails || node.summary)}</p></div>`;
  }

  if (node.type === 'link' && safeExternalUrl(node.url || node.rawMetadata?.url)) {
    const url = safeExternalUrl(node.url || node.rawMetadata?.url);
    return `<div class="content-preview link-preview"><span>LINK</span><div><strong>${escapeHtml(node.title)}</strong><small>${escapeHtml(url)}</small></div></div>`;
  }

  if (node.contentKind === 'file') {
    return `<div class="content-preview file-preview"><div class="file-icon">FILE</div><div><strong>${escapeHtml(node.fileName || node.title)}</strong><span>${escapeHtml(node.mimeType || 'File')}${node.fileSize ? ' · ' + escapeHtml(node.fileSize) : ''}</span></div></div>${node.extractedPreview ? `<p class="extracted-preview">${escapeHtml(node.extractedPreview)}</p>` : ''}`;
  }

  const text = node.contentText || node.summary;
  return `<div class="content-preview text-preview">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function safeExternalUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

function syncFilterColors() {
  const colors = palette();
  document.querySelectorAll('.filter').forEach(button => {
    const type = button.dataset.type;
    const dot = button.querySelector('.dot');
    if (dot && colors[type]) dot.style.background = colors[type];
  });
}

function applyTheme(theme, persist = true) {
  constellationColors=null;
  const dark = theme === 'dark';
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (persist) {
    try {
      localStorage.setItem('resonant-theme', dark ? 'dark' : 'light');
      localStorage.setItem('relay-theme', dark ? 'dark' : 'light');
    } catch {}
  }
  const toggle = document.querySelector('#themeToggle');
  if (toggle) {
    toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
  }
  syncFilterColors();
  render();
}

function setupFilterCounts() {
  document.querySelectorAll('.filter').forEach(button => {
    const type = button.dataset.type;
    const count = nodes.filter(node => node.type === type).length;
    const target = button.querySelector('.filter-count');
    if (target) target.textContent = String(count);
  });
}

function updateStats() {
  const visibilityContext = buildVisibilityContext();
  const currentNodes = visibleNodes(visibilityContext);
  const visible = new Set(currentNodes.map(n=>n.id));
  const countEdges = edges.filter(e=>visible.has(e.a)&&visible.has(e.b)).length;
  const clusters = new Set(currentNodes.map(n=>n.cluster));
  document.querySelector('#nodeCount').textContent = visible.size;
  document.querySelector('#edgeCount').textContent = countEdges;
  document.querySelector('#clusterCount').textContent = clusters.size;
  document.querySelector('#viewTitle').textContent =
    constellationEnabled&&galaxyPath.length&&!state.query ? (galaxyCenter?.title||'Cluster') : state.query ? `Results for “${state.query}”` :
    state.view === 'projects' ? 'Project anchors' :
    state.view === 'recent' ? 'Recently active knowledge' : 'Everything connected';
}

function fitGraph() {
  const scope=neighborhoodOnly&&state.selected?selectedNeighborhood():null;
  const visible = visibleNodes().filter(n=>!scope||scope.has(n.id));
  if (!visible.length || width <= 0 || height <= 0) {
    state.scale = 1;
    state.offsetX = 0;
    state.offsetY = 0;
    updateZoom();
    render();
    return;
  }

  prepareConstellation(visible);
  if(constellationEnabled){
    const b=constellationViewport();constellationBounds=b;
    constellationStretch=Math.max(1,Math.min(1.95,(b.right-b.left)/Math.max(100,b.bottom-b.top)*.83));
    const raw=visible.map(n=>constellationLayout.get(n.id)||n);
    const points=Array.from({length:12},(_,i)=>i*Math.PI/6).flatMap(yaw=>[-1.2,0,1.2].flatMap(pitch=>raw.map(p=>projectConstellationPoint(p,yaw,constellationStretch,pitch))));
    const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
    const minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
    const cx=constellationRootId?0:(minX+maxX)/2,cy=constellationRootId?0:(minY+maxY)/2;
    const dx=Math.max(70,Math.abs(minX-cx),Math.abs(maxX-cx)),dy=Math.max(70,Math.abs(minY-cy),Math.abs(maxY-cy));
    const px=Math.min(64,(b.right-b.left)*.11),py=Math.min(42,(b.bottom-b.top)*.11);
    state.scale=Math.max(.035,Math.min(2.4,((b.right-b.left)/2-px)/dx,((b.bottom-b.top)/2-py)/dy));
    state.offsetX=(b.left+b.right)/2-width/2-cx*state.scale;
    state.offsetY=(b.top+b.bottom)/2-height/2-cy*state.scale;
    updateZoom();render();return;
  }
  const xs = visible.map(node => constellationPosition(node).x);
  const ys = visible.map(node => constellationPosition(node).y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(120, maxX - minX);
  const spanY = Math.max(120, maxY - minY);

  const inspectorWidth = state.selected ? Math.min(360, width * .88) : 0;
  const availableWidth = Math.max(280, width - inspectorWidth);
  const paddingX = Math.min(150, Math.max(64, availableWidth * .1));
  const paddingY = Math.min(120, Math.max(64, height * .11));
  const scaleX = Math.max(.1, (availableWidth - paddingX * 2) / spanX);
  const scaleY = Math.max(.1, (height - paddingY * 2) / spanY);

  state.scale = Math.max(.1, Math.min(visible.length<16?2.4:1.45, Math.min(scaleX, scaleY)));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const targetX = availableWidth / 2;

  state.offsetX = targetX - width / 2 - centerX * state.scale;
  state.offsetY = -centerY * state.scale + 8;
  updateZoom();
  render();
}

function centerGraph() {
  fitGraph();
}

function updateZoom() {
  const value = `${Math.round(state.scale*100)}%`;
  document.querySelector('#zoomLabel').textContent = value;
  const mobileZoom = document.querySelector('#atlasMapZoomLabel');
  if (mobileZoom) mobileZoom.textContent = value;
}

function runRavin(prompt) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) return;

  const selected = state.selected ? nodes.find(node => node.id === state.selected) : null;
  const query = String(state.query || '').trim();
  const contextParts = [];
  if (selected?.title) contextParts.push(`I am currently viewing the Atlas node "${selected.title}".`);
  if (query) contextParts.push(`My current Atlas search is "${query}".`);
  contextParts.push(cleanPrompt);

  const url = new URL('https://enterarrow.com/ravin/');
  url.searchParams.set('from', 'atlas');
  url.searchParams.set('surface', 'atlas');
  url.searchParams.set('prompt', contextParts.join(' '));

  const result = document.querySelector('#ravinResult');
  if (result) {
    result.hidden = false;
    result.innerHTML = '<strong>Opening RAVIN…</strong><br><span style="color:var(--ink-faint)">Atlas context will follow you into the intelligence center.</span>';
  }

  window.location.assign(window.ArrowOS?.resolveHref?.(url.toString()) || url.toString());
}

const nodeDialog = document.querySelector('#nodeDialog');
const nodeForm = document.querySelector('#nodeForm');

function openNodeDialog() {
  nodeForm.reset();
  document.querySelector('#nodeRavin').checked = true;
  nodeDialog.showModal();
  setTimeout(() => document.querySelector('#nodeTitle').focus(), 0);
}

function closeNodeDialog() {
  nodeDialog.close();
}

document.querySelector('#themeToggle')?.addEventListener('click', () => {
  const choice = isDarkTheme() ? 'light' : 'dark';
  if (window.ArrowOS?.applyTheme) window.ArrowOS.applyTheme(choice, true);
  else applyTheme(choice);
});

window.addEventListener('arrow:motionchange', event => {
  if (event.detail?.reduced) stopRevealAnimation();
  constellationRefresh();
});
window.addEventListener('arrow:experiencechange', constellationRefresh);
document.addEventListener('visibilitychange', constellationRefresh);

window.addEventListener('arrow:adaptchange', () => { canvasFonts.identity = null; graphIdentityThemeCache = null; constellationRefresh(); });
window.addEventListener('arrow:accentchange', () => { graphIdentityThemeCache = null; constellationRefresh(); });
if (document.fonts?.ready) void document.fonts.ready.then(() => { canvasFonts.identity = null; render(); });
window.addEventListener('arrow:themechange', event => {
  graphIdentityThemeCache = null;
  applyTheme(event.detail?.resolved || document.documentElement.dataset.arrowTheme, false);
  syncFilterColors();
  render();
});

document.querySelector('#addNode').addEventListener('click', openNodeDialog);
document.querySelector('#closeDialog').addEventListener('click', closeNodeDialog);
document.querySelector('#cancelDialog').addEventListener('click', closeNodeDialog);

nodeForm.addEventListener('submit', event => {
  event.preventDefault();
  const title = document.querySelector('#nodeTitle').value.trim();
  if (!title) return;

  const type = document.querySelector('#nodeType').value;
  const clusterInput = document.querySelector('#nodeCluster').value.trim();
  const cluster = clusterInput || (type === 'project' ? title : 'Personal');
  const summary = document.querySelector('#nodeSummary').value.trim() || 'User-created Atlas node.';
  const externalUrl = safeExternalUrl(document.querySelector('#nodeUrl')?.value.trim());
  const position = customNodePosition(cluster);

  const node = {
    id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`,
    type,
    title,
    summary,
    contentKind: type === 'link' ? 'link' : 'text',
    contentText: summary,
    url: externalUrl,
    rawMetadata: externalUrl ? { url: externalUrl } : {},
    cluster,
    source: 'Atlas',
    ai: document.querySelector('#nodeRavin').checked,
    recent: 10,
    x: position.x,
    y: position.y,
    custom: true
  };

  nodes.push(node); reindex();
  attachCustomNode(node);
  saveCustomNodes();
  setupFilterCounts();
  updateStats();
  closeNodeDialog();
  fitGraph();
  selectNode(node.id);
});

nodeDialog.addEventListener('click', event => {
  if (event.target === nodeDialog) closeNodeDialog();
});

document.querySelector('#searchInput').addEventListener('input', e => {
  state.query = e.target.value.trim();
  if (state.query) state.expandedGroups.clear();
  if (state.selected && !isVisible(getNode(state.selected))) selectNode(null);
  updateStats();
  fitGraph();
});

document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') {
    e.preventDefault();
    if (matchMedia('(max-width: 760px)').matches) setAtlasFiltersOpen(true);
    document.querySelector('#searchInput').focus();
  }
  if (e.key === 'Escape') selectNode(null);
  if (
    e.key.toLowerCase() === 'f' &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)
  ) {
    e.preventDefault();
    fitGraph();
  }
});

document.querySelector('#resetFilters').addEventListener('click', () => {
  state.expandedGroups.clear();
  state.filters = new Set(Object.keys(labels));
  document.querySelectorAll('.filter').forEach(b=>b.classList.add('active'));
  updateStats();
  fitGraph();
});

document.querySelectorAll('.view-button').forEach(button => {
  button.addEventListener('click', () => {
    state.expandedGroups.clear();
    state.view = button.dataset.view;
    document.querySelectorAll('.view-button').forEach(b=>b.classList.toggle('active',b===button));
    if (state.selected && !isVisible(getNode(state.selected))) selectNode(null);
    updateStats();
    fitGraph();
  });
});

document.querySelectorAll('.prompt-chip').forEach(button => button.addEventListener('click', () => {
  const base = ['enterarrow.com','www.enterarrow.com'].includes(location.hostname)
    ? '/ravin/'
    : 'https://link9060.github.io/Project-R.A.V.I.N.-1.1/';
  const url = new URL(base, location.href);
  url.searchParams.set('from', 'atlas');
  url.searchParams.set('surface', 'atlas');
  url.searchParams.set('prompt', button.dataset.prompt || '');
  location.assign(window.ArrowOS?.resolveHref?.(url.toString()) || url.toString());
}));

// The map control layer is a second, consistent interface over existing graph
// functions. It doesn't mutate nodes, filters, or account state.
const mobileFilterToggle = document.querySelector('#atlasMobileFilters');
const mobileSidebar = document.querySelector('#atlasSidebar');
const mobileScrim = document.querySelector('#atlasMobileScrim');
function setAtlasFiltersOpen(open, restoreFocus = false) {
  const next = Boolean(open) && matchMedia('(max-width: 760px)').matches;
  document.documentElement.classList.toggle('atlas-filters-open', next);
  mobileFilterToggle?.setAttribute('aria-expanded', String(next));
  mobileFilterToggle?.setAttribute('aria-label', next ? 'Close Atlas filters' : 'Open Atlas filters');
  if (mobileScrim) mobileScrim.hidden = !next;
  if (next) mobileSidebar?.querySelector('#searchInput')?.focus({ preventScroll: true });
  else if (restoreFocus) mobileFilterToggle?.focus({ preventScroll: true });
}
mobileFilterToggle?.addEventListener('click', () => {
  setAtlasFiltersOpen(!document.documentElement.classList.contains('atlas-filters-open'), true);
});
mobileScrim?.addEventListener('click', () => setAtlasFiltersOpen(false, true));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.documentElement.classList.contains('atlas-filters-open')) {
    event.stopPropagation();
    setAtlasFiltersOpen(false, true);
  }
});
matchMedia('(min-width: 761px)').addEventListener('change', event => {
  if (event.matches) setAtlasFiltersOpen(false);
});
document.querySelector('#atlasMapFit')?.addEventListener('click', centerGraph);
document.querySelector('#atlasMapPlus')?.addEventListener('click', () => document.querySelector('#zoomIn')?.click());
document.querySelector('#atlasMapMinus')?.addEventListener('click', () => document.querySelector('#zoomOut')?.click());
document.querySelector('#centerGraph').addEventListener('click', centerGraph);
document.querySelector('#zoomIn').addEventListener('click', () => { state.scale=Math.min(2.2,state.scale*1.15); updateZoom(); render(); });
document.querySelector('#zoomOut').addEventListener('click', () => { state.scale=Math.max(.45,state.scale/1.15); updateZoom(); render(); });

const hoverCard = document.querySelector('#hoverCard');

function hideHoverCard() {
  hoverCard.classList.remove('visible');
  hoverCard.hidden = true;
}

function showHoverCard(node, x, y) {
  if (!node || state.dragging) {
    hideHoverCard();
    return;
  }
  const relationCount = edges.filter(edge => edge.a === node.id || edge.b === node.id).length;
  hoverCard.innerHTML = `
    <div class="hover-type">${escapeHtml(labels[node.type] || node.type)}</div>
    <strong>${escapeHtml(node.title)}</strong>
    <span>${escapeHtml(node.source)} · ${relationCount} relationship${relationCount === 1 ? '' : 's'}</span>
  `;
  hoverCard.hidden = false;
  const cardWidth = 190;
  const cardHeight = 74;
  hoverCard.style.left = Math.max(10, Math.min(width - cardWidth - 10, x + 14)) + 'px';
  hoverCard.style.top = Math.max(10, Math.min(height - cardHeight - 10, y + 14)) + 'px';
  requestAnimationFrame(() => hoverCard.classList.add('visible'));
}

function focusNode(node) {
  if (!node) return;
  selectNode(node.id);
  const inspectorWidth = Math.min(360, width * .88);
  const availableWidth = Math.max(280, width - inspectorWidth);
  state.scale = Math.max(1.05, Math.min(1.5, state.scale * 1.12));
  const position=constellationPosition(node);
  const b=constellationEnabled?constellationViewport():null;
  state.offsetX = (b?(b.left+b.right)/2:availableWidth/2) - width / 2 - position.x * state.scale;
  state.offsetY = (b?(b.top+b.bottom)/2-height/2:0)-position.y * state.scale;
  updateZoom();
  render();
}

canvas.addEventListener('mousemove', e => {
  const rect = canvas.getBoundingClientRect();
  const x=e.clientX-rect.left, y=e.clientY-rect.top;
  constellationPointer={x,y};
  if(constellationEnabled&&galaxyDrag)return;
  if (state.dragging) {
    state.offsetX = state.dragStart.ox + (x-state.dragStart.x);
    state.offsetY = state.dragStart.oy + (y-state.dragStart.y);
    render();
    return;
  }
  const hit = hitTest(x,y);
  const id = hit?.id || null;
  if (id !== state.hovered) { state.hovered=id; render(); }
  if (hit) showHoverCard(hit, x, y); else hideHoverCard();
  canvas.style.cursor = hit ? 'pointer' : 'grab';
});

canvas.addEventListener('mousedown', e => {
  if(constellationEnabled)return;
  const rect=canvas.getBoundingClientRect();
  const x=e.clientX-rect.left, y=e.clientY-rect.top;
  const hit=hitTest(x,y);
  if (hit) { selectNode(hit.id); return; }
  hideHoverCard();
  state.dragging=true;
  state.dragStart={x,y,ox:state.offsetX,oy:state.offsetY};
  canvas.classList.add('dragging');
});

addEventListener('mouseup', () => { state.dragging=false; canvas.classList.remove('dragging'); });

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  galaxyFlight=null;
  const rect=canvas.getBoundingClientRect();
  const mx=e.clientX-rect.left, my=e.clientY-rect.top;
  const before=screenToWorld(mx,my);
  const factor=Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0025);
  state.scale=Math.max(.1,Math.min(4,state.scale*factor));
  state.offsetX = mx-width/2-before.x*state.scale;
  state.offsetY = my-height/2-before.y*state.scale;
  updateZoom(); render();
},{passive:false});

canvas.addEventListener('mouseleave', () => { constellationPointer=null; hideHoverCard(); if (!state.dragging) { state.hovered=null; render(); } });

canvas.addEventListener('dblclick', e => {
  if(constellationEnabled)return;
  const rect = canvas.getBoundingClientRect();
  const hit = hitTest(e.clientX - rect.left, e.clientY - rect.top);
  if (hit) focusNode(hit);
});

// Pointer capture keeps the drag alive outside the canvas. A click is
// resolved only on release so grabbing a category never opens it accidentally.
const galaxyTouches=new Map();
function galaxyPointerPosition(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
canvas.addEventListener('pointerdown',e=>{
  if(!constellationEnabled||e.button!==0&&e.pointerType==='mouse')return;
  const p=galaxyPointerPosition(e);if(!constellationInside(p.x,p.y))return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
  galaxyTouches.set(e.pointerId,p);
  if(galaxyTouches.size>1){if(galaxyDrag)galaxyDrag.moved=true;return;}
  galaxyFlight=null;galaxyVelocity={yaw:0,pitch:0};
  const hit=hitTest(p.x,p.y);
  galaxyDrag={pointer:e.pointerId,id:hit?.id||null,mode:e.shiftKey?'pan':hit&&hit.id!==constellationRootId?'grab':'rotate',start:p,last:p,stamp:performance.now(),moved:false};
  hideHoverCard();state.hovered=null;render();
});
canvas.addEventListener('pointermove',e=>{
  if(!constellationEnabled)return;
  const p=galaxyPointerPosition(e);constellationPointer=p;
  if(!galaxyTouches.has(e.pointerId))return;
  const previous=galaxyTouches.get(e.pointerId);
  const other=[...galaxyTouches].find(([id])=>id!==e.pointerId)?.[1];
  galaxyTouches.set(e.pointerId,p);
  if(other){const old=Math.hypot(previous.x-other.x,previous.y-other.y),next=Math.hypot(p.x-other.x,p.y-other.y);if(old>5){state.scale=Math.max(.08,Math.min(4,state.scale*next/old));updateZoom();}if(galaxyDrag)galaxyDrag.moved=true;render();return;}
  const d=galaxyDrag;if(!d||d.pointer!==e.pointerId)return;
  const dx=p.x-d.last.x,dy=p.y-d.last.y,now=performance.now(),dt=Math.max(.012,(now-d.stamp)/1000);
  if(Math.hypot(p.x-d.start.x,p.y-d.start.y)>5)d.moved=true;
  d.last=p;d.stamp=now;if(!d.moved)return;
  if(d.mode==='grab'){
    const q=galaxySprings.get(d.id)||{x:0,y:0,vx:0,vy:0};
    q.x+=dx;q.y+=dy;q.vx=Math.max(-1800,Math.min(1800,dx/dt));q.vy=Math.max(-1800,Math.min(1800,dy/dt));galaxySprings.set(d.id,q);
  }else if(d.mode==='pan'){state.offsetX+=dx;state.offsetY+=dy;}
  else {constellationYaw+=dx*.009;constellationPitch+=dy*.007;galaxyVelocity.yaw=Math.max(-5,Math.min(5,dx*.009/dt));galaxyVelocity.pitch=Math.max(-4,Math.min(4,dy*.007/dt));}
  canvas.classList.add('dragging');render();
});
function galaxyEndPointer(e,cancelled=false){
  if(!constellationEnabled||!galaxyTouches.has(e.pointerId))return;
  galaxyTouches.delete(e.pointerId);
  if(galaxyTouches.size){if(galaxyDrag)galaxyDrag.moved=true;return;}
  const d=galaxyDrag;galaxyDrag=null;canvas.classList.remove('dragging');
  if(!d)return;
  if(cancelled||performance.now()-d.stamp>110){galaxyVelocity={yaw:0,pitch:0};const q=galaxySprings.get(d.id);if(q)q.vx=q.vy=0;}
  if(!cancelled&&!d.moved&&d.id){galaxyNavigate(getNode(d.id));return;}
  render();
}
canvas.addEventListener('pointerup',e=>galaxyEndPointer(e));
canvas.addEventListener('pointercancel',e=>galaxyEndPointer(e,true));
canvas.addEventListener('lostpointercapture',e=>galaxyEndPointer(e,true));

const systemTheme = matchMedia('(prefers-color-scheme: dark)');
systemTheme.addEventListener?.('change', event => {
  let explicit = false;
  try { explicit = Boolean(localStorage.getItem('resonant-theme') || localStorage.getItem('relay-theme')); } catch {}
  if (!explicit) applyTheme(event.matches ? 'dark' : 'light', false);
});

function applyRouteState({ fit = true } = {}) {
  const params = new URLSearchParams(window.location.search);
  const query = (params.get('q') || '').trim();
  const nodeId = (params.get('node') || '').trim();
  let handled = false;

  if (query) {
    state.query = query;
    document.querySelector('#searchInput').value = query;
    handled = true;
  }

  if (nodeId && getNode(nodeId)) {
    if(constellationEnabled&&!state.query){const n=getNode(nodeId);if(['collection','project'].includes(n.type)){galaxyNavigate(n);}else{const parent=n.parentId||edges.find(e=>e.type==='contains'&&e.b===n.id)?.a;if(parent&&getNode(parent)){galaxyPath=[parent];galaxyPage=0;}selectNode(nodeId);fitGraph();}}else selectNode(nodeId);
    handled = true;
  }

  if (handled) {
    updateStats();
    if (fit && !state.selected) fitGraph();
    else render();
  }

  return handled;
}

window.Atlas = window.FieldExplorer = {
  nodes,
  edges,
  state,
  labels,
  paletteDark,
  paletteLight,
  seedNodes,
  setupFilters,
  setupFilterCounts,
  syncFilterColors,
  updateStats,
  fitGraph,
  render,
  selectNode,
  getNode,
  reindex,
  visibleNodes,
  saveCustomNodes,
  attachCustomNode,
  closeNodeDialog,
  nodeDialog,
  nodeForm,
  startRevealAnimation,
  stopRevealAnimation,
  applyRouteState,
};

setupFilters();
setupFilterCounts();
syncFilterColors();
applyTheme(isDarkTheme() ? 'dark' : 'light', false);
updateStats();
updateZoom();
new ResizeObserver(resize).observe(canvas);
resize();
applyRouteState();
