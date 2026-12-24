import {defaultOptions,objectiveStats,type SearchOptions,type TargetStat} from '../../domain/optimizer';
import {Button,Check,Field,Input,More,Select,TextArea} from '../../app/ui';
import {setKind} from '../../domain/catalogue';
import setData from '../../data/relic-sets.json';
import {inventorySlots,type Inventory} from '../../domain/inventory';

export type BuildGoal={choice:''|'cv'|'stat'|'targets';options:SearchOptions;borrow:boolean};
export const newBuildGoal=():BuildGoal=>({choice:'',options:structuredClone(defaultOptions),borrow:false});
export const statLabel=(key:string)=>key==='cv'?'Build CV':key==='crit-index'?'ATK and CRIT index (not DPS)':key.replace('_',' %');

export default function GoalControls({value,onChange,inventory}:{value:BuildGoal;onChange:(next:BuildGoal)=>void;inventory:Inventory|null}){
  const {options}=value;
  const update=(patch:Partial<SearchOptions>)=>onChange({...value,options:{...options,...patch}});
  const cavern=options.requiredSets.filter(s=>setKind(s.id)!=='planar');
  const planar=options.requiredSets.find(s=>setKind(s.id)==='planar');
  const setNames:Record<string,{name:string}>=setData;
  const choices=[...new Map(inventory?.relics.map(r=>[r.setId,Object.hasOwn(setNames,r.setId)?setNames[r.setId].name:r.setName] as const)).entries()];
  function chooseSet(kind:'cavern'|'planar',index:number,id:string){
    const group=kind==='cavern'?[...cavern]:planar?[planar]:[];
    if(id)group[index]={id,pieces:group[index]?.pieces??2};else group.splice(index,1);
    update({requiredSets:kind==='cavern'?[...group,...(planar?[planar]:[])]:[...cavern,...group]});
  }
  function setSelect(kind:'cavern'|'planar',index:number,label:string){
    const selected=kind==='cavern'?cavern[index]:planar;
    return <Field>{label}<Select value={selected?.id??''} onChange={e=>chooseSet(kind,index,e.target.value)}><option value="">Any set</option>{selected&&!choices.some(([id])=>id===selected.id)&&<option value={selected.id}>Set {selected.id} (unavailable)</option>}{choices.filter(([id])=>setKind(id)===kind).map(([id,name])=><option key={id} value={id}>{name}</option>)}</Select></Field>;
  }
  const minimumKeys=[...new Set<TargetStat>(['SPD',...Object.keys(options.minimums??{}) as TargetStat[]])];
  return <div className="grid gap-4">
    <Field>Goal<Select value={value.choice} onChange={e=>{const choice=e.target.value as BuildGoal['choice'];onChange({...value,choice,options:{...options,goal:choice==='targets'?'targets':'maximize',minimums:choice==='targets'?options.minimums:undefined,objective:choice==='cv'?'cv':options.objective==='cv'?'ATK':options.objective}});}}><option value="">Choose a goal</option><option value="cv">CRIT value (CV)</option><option value="stat">One stat</option><option value="targets">Reach minimums, then maximize</option></Select></Field>
    {value.choice&&value.choice!=='cv'&&<Field>{value.choice==='targets'?'Then maximize':'Stat'}<Select value={options.objective} onChange={e=>update({objective:e.target.value as SearchOptions['objective']})}>{[...objectiveStats,'cv','crit-index'].map(key=><option key={key} value={key}>{statLabel(key)}</option>)}</Select></Field>}
    {value.choice==='targets'&&<fieldset className="grid gap-3"><legend className="mb-2 text-lg font-bold">Minimum targets</legend><div className="grid gap-3">{minimumKeys.map(stat=><div key={stat}><Field>Minimum {statLabel(stat)}<Input type="number" min="0" step="any" value={options.minimums?.[stat]??''} onChange={e=>update({minimums:{...options.minimums,[stat]:e.target.value===''?undefined:Number(e.target.value)}})}/></Field>{stat!=='SPD'&&<Button className="mt-2" onClick={()=>{const next={...options.minimums};delete next[stat];update({minimums:next});}}>Remove {statLabel(stat)} minimum</Button>}</div>)}</div><Field>Add minimum<Select value="" onChange={e=>{if(e.target.value)update({minimums:{...options.minimums,[e.target.value]:undefined}});}}><option value="">Choose another stat</option>{objectiveStats.filter(s=>!minimumKeys.includes(s)).map(s=><option key={s} value={s}>{statLabel(s)}</option>)}</Select></Field><p className="text-sm text-muted">Every minimum must be met. Going over earns nothing extra.</p></fieldset>}
    <fieldset className="grid gap-3"><legend className="mb-2 text-lg font-bold">Required sets</legend><div className="grid gap-3">{setSelect('cavern',0,'Cavern set')}{cavern[0]&&<Field>Cavern pieces<Select value={cavern[0].pieces} onChange={e=>update({requiredSets:[{...cavern[0],pieces:Number(e.target.value)},...(Number(e.target.value)===2?cavern.slice(1):[]),...(planar?[planar]:[])]})}><option value={2}>Two pieces</option><option value={4}>Four pieces</option></Select></Field>}{cavern[0]?.pieces===2&&setSelect('cavern',1,'Second Cavern set (optional)')}{setSelect('planar',0,'Planar set')}</div></fieldset>
    <Check checked={value.borrow} onChange={e=>onChange({...value,borrow:e.target.checked})}>Borrow from other characters</Check>
    <More title="Advanced search settings"><div className="grid gap-3"><div className="grid gap-3"><Field>Search mode<Select value={options.mode} onChange={e=>update({mode:e.target.value as SearchOptions['mode']})}><option value="exact">Exact search</option><option value="limited">Quick search (limited sampling)</option></Select></Field><Field>Combinations to check<Select value={options.budget} onChange={e=>update({budget:Number(e.target.value)})}>{[1000,10000,100000,1000000].map(n=><option key={n}>{n}</option>)}</Select></Field></div>
      <p className="text-sm text-muted">Exact checks every combination. Quick checks a spread of them and can miss better builds.</p>
      <div className="my-2">{(['includeLocked','includeDiscarded'] as const).map(key=><Check key={key} checked={options[key]} onChange={e=>update({[key]:e.target.checked})}>{key==='includeLocked'?'Include locked relics':'Include discarded relics'}</Check>)}</div>
      <Field>Leave out relic IDs (one per line)<TextArea rows={3} value={options.excludeIds.join('\n')} onChange={e=>update({excludeIds:e.target.value.split('\n').map(s=>s.trim())})}/></Field>
      <div className="grid gap-3">{inventorySlots.map(slot=><Field key={slot}>{slot} main stat<Select value={options.mainStats[slot]??''} onChange={e=>update({mainStats:{...options.mainStats,[slot]:e.target.value}})}><option value="">Any main stat</option>{options.mainStats[slot]&&!inventory?.relics.some(r=>r.slot===slot&&r.mainStat===options.mainStats[slot])&&<option value={options.mainStats[slot]}>{options.mainStats[slot]} (unavailable in current inventory)</option>}{[...new Set(inventory?.relics.filter(r=>r.slot===slot).map(r=>r.mainStat))].map(s=><option key={s}>{s}</option>)}</Select></Field>)}</div>
      <div className="grid gap-3">{objectiveStats.map(stat=><Field key={stat}>Maximum {statLabel(stat)}<Input type="number" min="0" step="any" value={options.maximums?.[stat]??''} onChange={e=>update({maximums:{...options.maximums,[stat]:e.target.value===''?undefined:Number(e.target.value)}})}/></Field>)}</div>
    </div></More>
  </div>;
}
