import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {candidateGroups,validateSearchOptions,type SearchReport,type Progress} from '../../domain/optimizer';
import {validateProfile,type BuildProfile,type Loadout} from '../../domain/comparison';
import {assessCurrentBuild,assessCandidate,classifySearch} from '../../domain/assessment';
import {formatStat,inventorySlots,type Inventory} from '../../domain/inventory';
import {OptimizerRunner} from './runner';
import {catalogueItem,formatMainStat} from '../../domain/catalogue';
import {RelicIcon} from '../../app/Equipment';
import {Alert,Button,More} from '../../app/ui';
import {CharacterIcon} from '../../app/CharacterArtwork';
import GoalControls,{statLabel,type BuildGoal} from './GoalControls';

export default function OptimizerWorkspace({inventory,profile,current,goal,onGoalChange,onApply,active}:{active:boolean;inventory:Inventory|null;profile:BuildProfile;current:Loadout;goal:BuildGoal;onGoalChange:(next:BuildGoal)=>void;onApply:(loadout:Loadout)=>void}){
  const {options}=goal;
  const owner=profile.origin?.characterId??profile.characterId;
  const pool=inventory?.relics.filter(r=>!r.location||r.location===owner||goal.borrow)??[];
  const groups=candidateGroups(pool,options);
  const combinations=groups.reduce((total,g)=>total*BigInt(g.length),1n);
  let blocked='';
  try{if(!inventory)throw new Error('Import an inventory to find builds.');validateProfile(profile);if(!goal.choice)throw new Error('Choose a goal to start.');validateSearchOptions(options);const missing=inventorySlots.filter((_,i)=>!groups[i].length);if(missing.length)throw new Error(`No usable relics for ${missing.join(', ')}. Allow more relics or loosen the filters.`);if(options.mode==='exact'&&combinations>BigInt(options.budget))throw new Error(`There are ${combinations.toLocaleString('en')} combinations, too many to check them all. Require a set or main stat, or use quick search.`);}catch(e){blocked=e instanceof Error?e.message:'Review the search inputs.';}
  const [cancelled,setCancelled]=useState(false);
  const [error,setError]=useState('');const [running,setRunning]=useState(false);const [report,setReport]=useState<SearchReport|null>(null);const [progress,setProgress]=useState<Progress|null>(null);
  const [selected,setSelected]=useState(0);
  const revision=useRef(0);
  const [runner]=useState(()=>new OptimizerRunner(()=>new Worker(new URL('../../workers/optimizer.worker.ts',import.meta.url),{type:'module'}),message=>{
    if(message.kind==='progress')setProgress(message.progress);
    else {setRunning(false);if(message.kind==='error')setError(message.message);else{setReport(message.report);setSelected(0);}}
  }));
  useLayoutEffect(()=>{revision.current++;runner.invalidate(revision.current);setRunning(false);setReport(null);setProgress(null);setError('');setCancelled(false);},[inventory,profile,current,goal,runner,active]);
  useEffect(()=>()=>runner.cancel(),[runner]);
  function start(){if(blocked)return;setCancelled(false);setReport(null);setProgress(null);setError('');try{setRunning(true);runner.start({profile:structuredClone(profile),relics:pool,options:structuredClone(options)},revision.current);}catch(e){setRunning(false);setError(e instanceof Error?e.message:'Could not start search.');}}
  function cancel(){runner.cancel();setRunning(false);setProgress(null);setReport(null);setError('');setCancelled(true);}
  const classification=classifySearch(report);
  const result=report?.results[selected];
  let delta:ReturnType<typeof assessCandidate>|null=null;let deltaError='';
  if(result)try{delta=assessCandidate(profile,current,result.loadout,options.objective);}catch(e){deltaError=e instanceof Error?e.message:'Current build cannot be compared.';}
  return <section className="wrap-anywhere" aria-label="Relic optimizer">
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]"><div className="grid gap-4 rounded-[28px] bg-card p-5 sm:p-7"><div><h3 className="text-3xl leading-none font-extrabold tracking-tight">Find a better build</h3><p className="mt-2 text-muted">Compares stats on the character page, not damage.</p></div><GoalControls value={goal} onChange={onGoalChange} inventory={inventory}/>
      <p className="text-sm text-muted">{groups.reduce((sum,g)=>sum+g.length,0)} relics to choose from: {goal.borrow?`unequipped, this character's, and ${pool.filter(r=>r.location&&r.location!==owner).length} worn by others`:`unequipped and this character's`}. {options.mode==='exact'?'Exact search.':'Quick search.'}</p>
      {blocked&&<p id="search-blocked" className="font-medium" role="status">{blocked}</p>}
      {options.mode==='exact'&&combinations>BigInt(options.budget)&&<Button onClick={()=>onGoalChange({...goal,options:{...options,mode:'limited'}})}>Use quick search</Button>}
      <div className="grid">{running?<Button onClick={cancel}>Cancel search</Button>:<Button variant="primary" className="min-h-14 text-lg" disabled={!!blocked} aria-describedby={blocked?'search-blocked':undefined} onClick={start}>Find builds</Button>}</div>
      {running&&<p role="status">Searching… {progress?`${progress.evaluated.toLocaleString('en')} of ${BigInt(progress.total).toLocaleString('en')} checked, ${progress.feasible.toLocaleString('en')} match`:'Preparing'}</p>}{error&&<Alert>{error}</Alert>}{cancelled&&<p role="status">Search cancelled.</p>}
    </div><section aria-label="Optimizer results" className="min-w-0">
      {!report?<div className="grid min-h-80 place-content-center justify-items-center gap-2 rounded-[28px] border-2 border-dashed border-line p-8 text-center"><h3 className="text-3xl font-extrabold tracking-tight">{running?'Searching your relics':'No results yet'}</h3><p className="text-muted">{running?'Results will appear when the search completes.':'Choose a goal, then find builds.'}</p></div>:<>
        <h3 className="text-3xl leading-tight font-extrabold tracking-tight">{classification.kind==='exact-optimum'?'Best in this relic pool':classification.kind==='best-found'?'Best found':classification.kind==='no-feasible'?'No build meets these targets in this relic pool':'No matching build found in this search'}</h3>
        <p className="mt-1 text-muted">{report.exhaustive?'Every combination was checked.':'Only part of the combinations were checked, so a better build may exist.'}</p>
        {report.invalid>0&&<p>{report.invalid} combinations could not be calculated and were left out.</p>}
        {result&&<><ol className="mt-5 flex flex-wrap gap-2">{report.results.map((r,i)=><li key={i}><button className="grid min-h-11 rounded-2xl bg-card px-4 py-2.5 text-left hover:bg-soft aria-pressed:bg-pop aria-pressed:text-on-pop" aria-pressed={i===selected} onClick={()=>setSelected(i)}><span className="text-sm">Build {i+1}</span> <strong className="font-bold tabular-nums">{statLabel(options.objective)} {r.score.toFixed(3)}</strong></button></li>)}</ol>
          <div className="mt-5 grid gap-1.5 rounded-[28px] bg-brand p-6 text-on-brand [--focus:#fff] sm:p-8"><h4 className="text-4xl leading-tight font-extrabold tracking-tight tabular-nums">Build {selected+1}: {statLabel(options.objective)} {result.score.toFixed(3)}</h4>
          <p className="text-lg font-semibold tabular-nums">SPD {result.totals.SPD.toFixed(3)}, CRIT Rate {result.totals['CRIT Rate_'].toFixed(3)}%, CRIT DMG {result.totals['CRIT DMG_'].toFixed(3)}%</p>
          <p>{assessCurrentBuild(profile,result.loadout,options).targets.status==='met'?'Targets met':goal.choice==='targets'?'Check the targets':'No minimums set'}</p>
          {delta&&<p>{delta.currentPartial?'Compared with your current build, which has empty slots':'Compared with your current build'}: {delta.changedSlots.length} {delta.changedSlots.length===1?'relic changes':'relics change'}, {statLabel(options.objective)} {delta.objectiveChange>=0?'+':''}{delta.objectiveChange.toFixed(3)}, SPD {delta.stats.find(s=>s.key==='SPD')!.delta>0?'+':''}{delta.stats.find(s=>s.key==='SPD')!.delta.toFixed(3)}</p>}{deltaError&&<p>{deltaError}</p>}<Button variant="pop" className="mt-3 justify-self-start px-7 text-lg" onClick={()=>onApply(structuredClone(result.loadout))}>Compare build</Button></div>
          <div className="my-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{inventorySlots.map(slot=>{const r=result.loadout[slot]!;const item=catalogueItem(r);return <div key={slot} className="flex min-w-0 flex-col items-start rounded-3xl bg-card p-4"><span className="flex w-full items-start justify-between gap-3"><RelicIcon image={item?`relic/${item.icon}`:null} rarity={r.rarity} size="lg"/><span className="text-sm text-muted">{slot}</span></span><strong className="mt-3 leading-tight font-bold">{item?.name??r.setName}</strong><span className="mt-2 text-[28px] leading-none font-bold tabular-nums">{formatMainStat(r)}</span><span className="text-sm text-muted">{r.mainStat}</span><span className="mt-2 flex items-center gap-2 text-sm text-muted">{r.location&&<CharacterIcon id={r.location} name={inventory?.characters.find(c=>c.id===r.location)?.name??''}/>}{r.location&&r.location!==owner?`Borrowed from ${inventory?.characters.find(c=>c.id===r.location)?.name??r.location}`:r.location?'Already equipped':'Not equipped'}</span><More className="mt-1 text-sm" title="Relic details" summaryLabel={`${slot} relic details`}><p>Active substats: {r.substats.map(s=>formatStat(s).join(' ')).join(', ')||'none'}.</p><p className="text-xs text-muted">ID {r.id}</p></More></div>;})}</div>
          {result.warnings.map(w=><p key={w}>{w}</p>)}
        </>}
        <More title="Search details"><div className="grid max-w-[80ch] gap-2 text-sm text-muted"><p>{report.evaluated.toLocaleString('en')} of {BigInt(report.total).toLocaleString('en')} combinations checked: {report.feasible.toLocaleString('en')} match, {report.rejected.toLocaleString('en')} do not. The best ten are shown.</p><p>{inventorySlots.map((s,i)=>`${s}: ${report.counts[i]}`).join(', ')}</p>{report.invalidReasons.map(reason=><p key={reason}>{reason}</p>)}{report.missedBounds.map(bound=><p key={bound.stat}>{statLabel(bound.stat)}: {bound.builds.toLocaleString('en')} builds missed this limit.</p>)}</div></More>
      </>}
      <More title="What is counted"><div className="grid max-w-[80ch] gap-2 text-sm text-muted"><p>Always-on set bonuses count. Conditional effects, major Traces, Eidolons, Light Cone passives and rotations do not. CV is 2 × CRIT Rate + CRIT DMG for the whole build, without a 100% cap. The ATK and CRIT index is not DPS.</p></div></More>
    </section></div>
  </section>;
}
