import { openView } from '../../app/view';
import SpeedWorkspace from '../speed/SpeedWorkspace';
import OptimizerWorkspace from '../optimizer/OptimizerWorkspace';
import {newBuildGoal,statLabel,type BuildGoal} from '../optimizer/GoalControls';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {objectiveScore} from '../../domain/optimizer';
import {calculateBuild,emptyProfile,equippedLoadout,statKeys,type Comparison,type BuildProfile,type Loadout} from '../../domain/comparison';
import {assessCurrentBuild,assessEquipment} from '../../domain/assessment';
import {formatStat,inventorySlots,type Inventory,type InventorySlot} from '../../domain/inventory';
import {catalogueItem,formatMainStat} from '../../domain/catalogue';
import {decodeComparisons,encodeComparisons,loadComparisons,saveComparisons} from '../../storage/comparison';
import {EmptyTile,RelicIcon} from '../../app/Equipment';
import {Alert,Button,Field,FileButton,Input,More,Notice,PillPanel,Select} from '../../app/ui';
import {hasCharacterProfile,resolveCharacterProfile} from '../../domain/character-profiles';
import {CharacterHero,PortraitRow} from '../../app/CharacterArtwork';
import {characterArtwork} from '../../domain/character-art';

type ReferenceSource='current'|'reference'|'saved';
type PendingBuild={pair:Comparison;source:ReferenceSource};
export default function ComparisonWorkspace({inventory,optimizerVisible=false,speedVisible=false,request=null}:{inventory:Inventory|null;optimizerVisible?:boolean;speedVisible?:boolean;request?:{owner:string}|null}) {
  const [profile,setProfile]=useState<BuildProfile>(structuredClone(emptyProfile));
  const [a,setA]=useState<Loadout>({});const [b,setB]=useState<Loadout>({});
  const [precision,setPrecision]=useState<Comparison['precision']>('unknown');
  const [owner,setOwner]=useState('');const [rosterSearch,setRosterSearch]=useState('');
  const [slot,setSlot]=useState<InventorySlot>('Head');const [search,setSearch]=useState('');const [page,setPage]=useState(0);
  const [saved,setSaved]=useState<Comparison[]>([]);const [name,setName]=useState('');const [error,setError]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(true);
  const [pending,setPending]=useState<Comparison[]|null>(null);
  const [coneChoice,setConeChoice]=useState('equipped');
  const [setupOpen,setSetupOpen]=useState(true);
  const [pendingInit,setPendingState]=useState<PendingBuild|null>(null);
  const pendingRef=useRef<PendingBuild|null>(null);
  function setPendingInit(next:PendingBuild|null){pendingRef.current=next;setPendingState(next);}
  const [storageReady,setStorageReady]=useState(false);const [dirty,setDirty]=useState(false);
  const [referenceSource,setReferenceSource]=useState<ReferenceSource>('reference');const [sourceInventory,setSourceInventory]=useState<Inventory|null>(null);
  const [allStats,setAllStats]=useState(false);const [pickerOpen,setPickerOpen]=useState(false);
  const picker=useRef<HTMLDetailsElement>(null);
  const [goals,setGoals]=useState<Record<string,BuildGoal>>({});
  const [initialGoal]=useState(newBuildGoal);
  const profileCharacterId=profile.origin?.characterId??profile.characterId;
  const goalKey=profileCharacterId??'manual';const goal=goals[goalKey]??initialGoal;
  function changeGoal(next:BuildGoal){setGoals(previous=>({...previous,[goalKey]:next}));}
  const referenceTitle=referenceSource==='current'&&sourceInventory===inventory?'Current build':referenceSource==='saved'?'Saved build':'Reference build';
  const characterName=profileCharacterId?(characterArtwork(profileCharacterId)?.name??inventory?.characters.find(c=>c.id===profileCharacterId)?.name??`Character ${profileCharacterId}`):'';
  useLayoutEffect(()=>{setPendingInit(null);setConeChoice('equipped');},[inventory]);
  function chooseCharacter(id:string){setOwner(id);setConeChoice('equipped');setSetupOpen(true);setPendingInit(null);setError('');}
  useLayoutEffect(()=>{if(request)chooseCharacter(request.owner);},[request]);
  useEffect(()=>{let active=true;loadComparisons().then(value=>{if(active){setSaved(value);setStorageReady(true);}}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Could not load saved builds.');}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[]);
  function editProfile(next:BuildProfile){setPendingInit(null);setDirty(true);setProfile({...next,origin:next.origin?{...next.origin,mode:'edited'}:undefined});}
  function applyPair({pair,source}:PendingBuild){setProfile(structuredClone(pair.profile));setA(structuredClone(pair.a));setB(structuredClone(pair.b));setPrecision(pair.precision);setPendingInit(null);setReferenceSource(source);setSourceInventory(source==='current'?inventory:null);setDirty(false);setSetupOpen(false);setName(pair.name);setOwner(pair.profile.origin?.characterId??pair.profile.characterId??'');setError('');setMessage(source==='saved'?`Loaded saved build: ${pair.name}`:pair.profile.origin?`${pair.profile.name} is ready. Both builds start from the relics equipped now.`:'Relics loaded. Now enter the base stats under Base stats.');}
  function requestPair(next:PendingBuild){if(dirty){setPendingInit(next);setError('');}else applyPair(next);}
  function initialize(useBaseline:boolean){
    if(!inventory||!owner)return;
    try{const loadout=equippedLoadout(inventory.relics,owner);let nextProfile:BuildProfile={...structuredClone(emptyProfile),characterId:owner,name:inventory.characters.find(c=>c.id===owner)?.name??`Character ${owner}`};
      if(useBaseline){const resolved=resolveCharacterProfile(inventory,owner,{baselineKit:true,lightCone:coneChoice});if(!resolved.profile)throw new Error(resolved.issues.join(' '));nextProfile=resolved.profile;}
      requestPair({pair:{name:'',profile:nextProfile,a:loadout,b:structuredClone(loadout),precision:inventory.precision},source:'current'});
    }catch(e){setError(e instanceof Error?e.message:'Could not load this character.');}
  }
  function result(loadout:Loadout){try{return {value:calculateBuild(profile,loadout),error:''};}catch(e){return {value:null,error:e instanceof Error?e.message:'Profile incomplete.'};}}
  const resultA=result(a),resultB=result(b);
  let assessment:ReturnType<typeof assessCurrentBuild>|null=null;let candidateAssessment:ReturnType<typeof assessCurrentBuild>|null=null;let assessmentError='';
  try{assessment=assessCurrentBuild(profile,a,goal.options);candidateAssessment=assessCurrentBuild(profile,b,goal.options);}catch(e){assessmentError=e instanceof Error?e.message:'Could not assess this build.';}
  async function save():Promise<boolean>{
    setError('');setMessage('');
    if(busy||!storageReady){setError('Saved builds could not be opened. Reload the page or restore a backup first.');return false;}
    if(!name.trim()||name.length>100){setError('Give this build a name of up to 100 characters.');return false;}
    if(!resultA.value||!resultB.value){setError(resultA.error||resultB.error);return false;}
    const pair:Comparison={name:name.trim(),profile:structuredClone(profile),a:structuredClone(a),b:structuredClone(b),precision};
    const next=[...saved.filter(s=>s.name!==pair.name),pair];setBusy(true);
    try{await saveComparisons(next);setSaved(next);setDirty(false);setMessage('Build saved in this browser.');return true;}
    catch(e){setError(e instanceof Error?e.message:'Could not save candidate.');return false;}finally{setBusy(false);}
  }
  async function saveAndSwitch(){const next=pendingInit;if(next&&await save()&&pendingRef.current===next)applyPair(next);}
  async function readBackup(file:File|undefined){if(!file)return;setError('');setPending(null);setBusy(true);try{if(file.size>20*1024*1024)throw new Error('Comparison backup exceeds 20 MiB.');setPending(decodeComparisons(await file.text()));}catch(e){setError(e instanceof Error?e.message:'Could not read backup.');}finally{setBusy(false);}}
  async function replaceSaved(){if(!pending)return;setBusy(true);try{await saveComparisons(pending);setSaved(pending);setStorageReady(true);setPending(null);setMessage('Saved builds restored. Load one to see it.');setError('');}catch(e){setError(e instanceof Error?e.message:'Could not restore builds.');}finally{setBusy(false);}}
  function download(){const url=URL.createObjectURL(new Blob([encodeComparisons(saved)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='orbit-comparisons.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function restoreEquipment(){if(!inventory||!profileCharacterId)return;try{const equipment=equippedLoadout(inventory.relics,profileCharacterId);setA(equipment);setReferenceSource('current');setSourceInventory(inventory);setDirty(true);setMessage('The current build shows your equipped relics again. The candidate is unchanged.');}catch(e){setError(e instanceof Error?e.message:'Could not restore current equipment.');}}
  function numberInput(group:'base'|'cone',key:keyof BuildProfile['cone']|'SPD'){
    const value=group==='base'?profile.base[key]:profile.cone[key as keyof BuildProfile['cone']];
    return <Field key={`${group}-${key}`}>{group==='base'?'Character':'Light Cone'} base {key}<Input type="number" min="0" max="1000000" step="any" value={Number.isFinite(value)?value:''} onChange={e=>editProfile({...profile,[group]:{...profile[group],[key]:e.target.value===''?NaN:Number(e.target.value)}})}/></Field>;
  }
  function slotsFor(loadout:Loadout,other:Loadout,editable:boolean){return inventorySlots.map(s=>{const relic=loadout[s];const item=relic&&catalogueItem(relic);const changed=editable&&relic?.id!==other[s]?.id;return <div key={s} className={`flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl p-3 sm:flex-nowrap ${changed?'bg-pop text-on-pop **:text-on-pop [&_button]:bg-transparent [&_button]:border-on-pop/40 [&_button]:hover:bg-pop-deep':'bg-card'}${editable&&pickerOpen&&s===slot?' outline-4 outline-ink':''}`}>{relic?<RelicIcon image={item?`relic/${item.icon}`:null} rarity={relic.rarity}/>:<EmptyTile/>}<div className="grid min-w-0 flex-1 leading-snug"><span className="text-sm text-muted">{s}{changed&&<b className="font-bold">, changed</b>}</span><strong className="font-bold">{relic?item?.name??relic.setName:'Empty slot'}</strong>{relic&&<span className="text-sm tabular-nums">{relic.mainStat} {formatMainStat(relic)}</span>}</div>{editable&&<div className="flex basis-full gap-2 *:flex-1 sm:basis-auto sm:*:flex-none"><Button aria-label={`Choose ${s}`} onClick={()=>{setSlot(s);setPage(0);setPickerOpen(true);requestAnimationFrame(()=>picker.current?.scrollIntoView?.());}}>Choose</Button><Button disabled={!relic} onClick={()=>{const next={...b};delete next[s];setB(next);setDirty(true);}} aria-label={`Clear candidate ${s}`}>Clear</Button></div>}</div>;});}
  const candidates=inventory?.relics.filter(r=>r.slot===slot&&`${r.id} ${r.setName} ${r.mainStat} ${catalogueItem(r)?.name??''}`.toLowerCase().includes(search.trim().toLowerCase()))??[];
  const pages=Math.max(1,Math.ceil(candidates.length/24)),currentPage=Math.min(page,pages-1);
  const important=new Set(['SPD','CRIT Rate_','CRIT DMG_',goal.options.objective,...Object.keys(goal.options.minimums??{})]);
  const speedSource=resultB.value&&assessEquipment(b).complete?{name:profile.name,baseSPD:profile.base.SPD,panelSPD:resultB.value.totals.SPD,precision}:null;
  const formName=(c:{id:string;name:string})=>characterArtwork(c.id)?.name??c.name;
  const roster=(inventory?.characters.filter(c=>c.id===owner||`${formName(c)} ${c.name} ${c.id}`.toLowerCase().includes(rosterSearch.trim().toLowerCase()))??[]).sort((x,y)=>(y.progression?.level??0)-(x.progression?.level??0)||formName(x).localeCompare(formName(y)));
  const selectedCharacter=inventory?.characters.find(c=>c.id===owner);
  const started=!!profile.name||[...Object.values(a),...Object.values(b)].some(Boolean);
  const rounded=(value:number)=>Number(value.toFixed(3));
  const signed=(value:number)=>`${rounded(value)>0?'+':''}${(rounded(value)||0).toFixed(3)}`;
  const deltaClass=(value:number)=>rounded(value)>0?'text-up':rounded(value)<0?'text-down':undefined;
  const heroName=started?characterName||profile.name||'Manual profile':selectedCharacter?formName(selectedCharacter):'Pick a character';
  // Another character is picked while a build is open: their setup moves above that build.
  const switching=started&&!!selectedCharacter&&owner!==profileCharacterId;
  const panels=<div className="my-4 flex flex-wrap items-start gap-3">
    {selectedCharacter&&<PillPanel primary open={setupOpen} onToggle={e=>setSetupOpen(e.currentTarget.open)} title={`Set up ${formName(selectedCharacter)}`}><div className="flex flex-wrap items-end gap-3">
      <p className="basis-full text-muted">{selectedCharacter.progression?.level?`Level ${selectedCharacter.progression.level}`:'Level unknown'}{selectedCharacter.progression?.path?`, ${selectedCharacter.progression.path}`:''}. {hasCharacterProfile(owner)?'Loading uses Orbit’s data for base stats and your unlocked Traces.':'Orbit has no stat data for this character yet.'}</p>
      {hasCharacterProfile(owner)?<><Field className="w-full sm:w-80">Light Cone<Select value={coneChoice} onChange={e=>{setConeChoice(e.target.value);setPendingInit(null);}}><option value="equipped">Equipped: {inventory?.lightCones.find(c=>c.location===owner)?.name??'unknown'}</option><option value="none">No Light Cone</option>{inventory?.lightCones.filter(c=>c.location!==owner).map(c=><option key={c.uid} value={`owned:${c.uid}`}>{c.name}{c.level?`, level ${c.level}`:''}</option>)}</Select></Field>
        <Button variant="primary" disabled={busy} onClick={()=>initialize(true)}>Load character</Button></>:null}
      <Button disabled={busy} onClick={()=>initialize(false)}>Enter stats manually</Button></div></PillPanel>}
    <PillPanel title="Base stats"><div className="grid gap-4"><p>{profile.origin?profile.origin.mode==='edited'?'From Orbit’s data, edited by you.':'From Orbit’s data.':'Entered by you.'}</p><Field>Character/profile name<Input value={profile.name} maxLength={100} onChange={e=>editProfile({...profile,name:e.target.value})}/></Field><p>White numbers from the in-game stats page, without relics.{profile.origin?' Unlocked Traces, CRIT and energy regeneration are already included.':''}</p><div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">{(['HP','ATK','DEF','SPD'] as const).map(k=>numberInput('base',k))}{(['HP','ATK','DEF'] as const).map(k=>numberInput('cone',k))}</div><More title="Extra stats"><div className="grid gap-4"><p>Add Traces or other bonuses. Percent stats use percentage points.</p><div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4">{statKeys.map(k=><Field key={k}>{statLabel(k)} correction<Input type="number" min="-1000000" max="1000000" step="any" value={Number.isFinite(profile.corrections[k]??0)?profile.corrections[k]??0:''} onChange={e=>editProfile({...profile,corrections:{...profile.corrections,[k]:e.target.value===''?NaN:Number(e.target.value)}})}/></Field>)}</div></div></More></div></PillPanel>
    <PillPanel title="What is counted"><div className="grid gap-4"><p>Counted: base stats, relics, always-on set bonuses and unlocked stat Traces. Not counted: conditional effects, major Traces, Eidolons, Light Cone passives and combat buffs. Empty slots add nothing.</p><p>Relic values: {precision==='ocr'?'read from the screen, without hidden SPD decimals':precision==='packet'?'exact decimals':'unknown precision'}.</p>{profile.origin&&<><p className="text-sm text-muted wrap-anywhere">Character {profile.origin.characterId}, game data {profile.origin.cataloguePin}</p>{profile.origin.notes.map(note=><p key={note}>{note}</p>)}</>}</div></PillPanel>
    <PillPanel title="Saved builds and backups"><div className="grid gap-4"><section className="grid gap-4" aria-label="Saved comparisons"><p>{saved.length?`${saved.length} of 20 saved.`:'No saved builds yet.'} Saving under the same name replaces that build. This backup does not include your inventory.</p><div className="flex flex-wrap items-end gap-3">{saved.map(s=><Button key={s.name} onClick={()=>requestPair({pair:s,source:'saved'})}>Load {s.name}</Button>)}<Button disabled={busy||!saved.length} onClick={download}>Download builds backup</Button><FileButton accept=".json,application/json" disabled={busy} onChange={e=>{void readBackup(e.target.files?.[0]);e.target.value='';}}>Restore builds backup</FileButton></div>{pending&&<Notice className="grid gap-4"><p>Replace your saved builds with the {pending.length} in this file? The build you are editing stays open.</p><div className="flex flex-wrap gap-3 text-ink"><Button variant="primary" disabled={busy} onClick={()=>void replaceSaved()}>Replace saved builds</Button><Button disabled={busy} onClick={()=>setPending(null)}>Cancel restore</Button></div></Notice>}</section></div></PillPanel>
    </div>;
  return <><div hidden={speedVisible}><section className="min-w-0 wrap-anywhere" aria-labelledby="comparison-heading"><fieldset className="min-w-0" disabled={busy} aria-label="Build workspace controls">
    <h2 id="comparison-heading" className="sr-only">{optimizerVisible?'Optimize this character':'Review your build'}</h2>
    {!!inventory?.characters.length&&<div className="mb-4 grid grid-cols-1 gap-x-6 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
      <div><h3 className="text-xl font-bold">Your characters</h3>{inventory.characters.length>8&&<Field className="mt-2">Search characters<Input type="search" value={rosterSearch} onChange={e=>setRosterSearch(e.target.value)}/></Field>}</div>
      {roster.length?<PortraitRow pressed label="Your characters" people={roster.map(c=>({id:c.id,name:formName(c)}))} selected={owner} onSelect={chooseCharacter}/>:<p className="py-4 text-muted">No character matches this search.</p>}
    </div>}
    {error&&<div className="mb-4"><Alert>{error}</Alert></div>}{message&&<p className="mb-4 font-medium text-up" role="status">{message}</p>}
    {pendingInit&&<section aria-label="Unsaved build changes" className="mb-5 grid gap-4 rounded-3xl bg-pop p-5 text-on-pop sm:px-7"><p>You have unsaved changes. Save them before switching? Discarding does not affect saved builds.</p><Field className="max-w-96 text-on-pop!">Draft name<Input value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></Field><div className="flex flex-wrap gap-3 text-ink"><Button variant="primary" disabled={busy||!storageReady} onClick={()=>void saveAndSwitch()}>Save draft</Button><Button disabled={busy} onClick={()=>applyPair(pendingInit)}>Discard changes</Button><Button disabled={busy} onClick={()=>{setPendingInit(null);setOwner(profileCharacterId??'');setMessage('Kept your current draft.');}}>Cancel switch</Button></div></section>}
    {switching&&panels}
    <CharacterHero compact={!started||optimizerVisible} id={started?profileCharacterId:selectedCharacter?.id} name={heroName} alt={`${heroName} artwork for the selected profile`} caption={started?profile.origin?profile.origin.mode==='edited'?'Edited stats':'Stats from Orbit’s data':'Stats entered by you':selectedCharacter?'Not loaded yet. Load this character below to see the build.':!inventory?'Import an inventory to pick a character, or enter your own numbers under Base stats.':inventory.characters.length?'Their equipped relics become the current build.':'This import has no character list. Scan again, or enter your own numbers under Base stats.'}>
      {!inventory&&!started&&<a className="inline-flex min-h-11 items-center rounded-full bg-pop px-7 text-lg font-semibold text-on-pop hover:bg-pop-deep" href="/inventory">Go to Inventory</a>}
      <section aria-label="Current build assessment" className="grid justify-items-start gap-1 text-brand-muted" hidden={!started&&!error}><h3 className="font-semibold">{referenceTitle}, {assessment?.equipment.filledCount??assessEquipment(a).filledCount}/6 slots</h3><p className="text-3xl leading-tight font-bold text-on-brand">{!resultA.value?'Profile incomplete':assessment?.targets.status==='met'?'Targets met':assessment?.targets.status==='below'?'Below target':'No targets selected'}</p>{!resultA.value&&<p>{resultA.error}</p>}{assessmentError&&<p role="alert" className="font-semibold text-pop">{assessmentError}</p>}{assessment?.targets.gaps.map(g=><p key={g.stat}>{statLabel(g.stat)}: {String(g.actual)} {g.met?'meets':g.gap<0?'<':'>'} {g.met?`target range (${g.minimum??'no minimum'} to ${g.maximum??'no maximum'})`:String(g.gap<0?g.minimum:g.maximum)}{!g.met&&`, gap ${String(g.gap)}`}</p>)}{assessment?.warnings.map(w=><p key={w}>{w}</p>)}{!optimizerVisible&&<Button variant="pop" className="mt-4 px-7 text-lg" disabled={!resultA.value||!inventory} onClick={()=>{openView('optimizer');}}>Find upgrades</Button>}</section>
    </CharacterHero>
    {!switching&&panels}
    <div className="mt-8" hidden={!optimizerVisible}><OptimizerWorkspace active={optimizerVisible} inventory={inventory} profile={profile} current={a} goal={goal} onGoalChange={changeGoal} onApply={loadout=>{setB(loadout);setDirty(true);setPrecision(inventory?.precision===precision?precision:Object.values(a).some(Boolean)?'unknown':inventory?.precision??'unknown');setMessage('Build copied to Candidate. Your current build is unchanged.');openView('comparison');}}/></div>
    <div className="mt-8" hidden={optimizerVisible||!started}>
      <section aria-label="Stat comparison" className="grid min-w-0 grid-cols-1 justify-items-start gap-2 rounded-[28px] bg-card p-5 sm:p-7 [&>p]:text-muted"><h3 className="text-3xl font-extrabold tracking-tight">What changes?</h3>{!resultA.value||!resultB.value?<p>{resultA.error||resultB.error}</p>:<>
        {(!assessEquipment(a).complete||!assessEquipment(b).complete)&&<p>Some slots are empty, so these totals are partial.</p>}
        <p>Changed slots: {inventorySlots.filter(s=>a[s]?.id!==b[s]?.id).join(', ')||'none'}.</p>
        {candidateAssessment&&<div aria-label="Candidate target status"><p>Candidate: {candidateAssessment.targets.status==='met'?'Targets met':candidateAssessment.targets.status==='below'?'Below target':'No targets selected'}</p>{candidateAssessment.targets.gaps.filter(g=>!g.met).map(g=><p key={g.stat}>{statLabel(g.stat)}: {String(g.actual)} {g.gap<0?'<':'>'} {String(g.gap<0?g.minimum:g.maximum)}</p>)}{candidateAssessment.warnings.map(w=><p key={w}>{w}</p>)}</div>}
        <Button aria-expanded={allStats} onClick={()=>setAllStats(!allStats)}>{allStats?'Key stats':'All stats'}</Button>
        <div className="my-3 w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison values"><table className="w-full min-w-md text-right tabular-nums [&_td]:py-2.5 [&_td]:text-lg [&_td]:font-semibold [&_th]:py-2.5 [&_th]:font-medium [&_th:first-child]:text-left [&_tr]:border-b [&_tr]:border-line"><thead className="text-muted"><tr><th>Stat</th><th>{referenceTitle}</th><th>Candidate</th><th>Change</th></tr></thead><tbody>
          {(allStats||goal.options.objective==='cv')&&<tr><th>Build CV</th><td>{objectiveScore(resultA.value.totals,'cv').toFixed(3)}</td><td>{objectiveScore(resultB.value.totals,'cv').toFixed(3)}</td><td className={deltaClass(objectiveScore(resultB.value.totals,'cv')-objectiveScore(resultA.value.totals,'cv'))}>{signed(objectiveScore(resultB.value.totals,'cv')-objectiveScore(resultA.value.totals,'cv'))}</td></tr>}
          {statKeys.filter(k=>!['HP_','ATK_','DEF_','SPD_'].includes(k)&&(allStats||important.has(k))).map(k=>{const av=resultA.value!.totals[k],bv=resultB.value!.totals[k];return <tr key={k}><th>{statLabel(k)}</th><td>{av.toFixed(3)}</td><td>{bv.toFixed(3)}</td><td className={deltaClass(bv-av)}>{signed(bv-av)}</td></tr>;})}
        </tbody></table></div>
        <More title="Set effects">{([['Reference',resultA.value],['Candidate',resultB.value]] as const).map(([side,value])=><div key={side}><h4 className="mt-3 font-bold">{side}</h4>{value.activeSets.map(s=><p className="mt-2 max-w-[80ch] text-muted" key={`${s.id}-${s.pieces}`}>{s.name}, {s.pieces} pieces<br/>{s.description}<br/>Counted: {s.applied.join(', ')||'nothing, this effect is conditional'}.</p>)}{value.warnings.map(w=><p key={w}>{w}</p>)}</div>)}</More>
      </>}</section>
      {referenceTitle!=='Current build'&&<p className="mt-6 text-muted">{referenceTitle} is a saved copy, not what is equipped in game now.</p>}
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">{([[referenceTitle,a,b,false],['Candidate',b,a,true]] as const).map(([title,side,other,editable])=><section key={editable?'candidate':'reference'} aria-label={title} className="grid content-start gap-3 lg:row-span-7 lg:grid-rows-subgrid"><h3 className="text-3xl font-extrabold tracking-tight max-lg:mt-4">{title}</h3>{slotsFor(side,other,editable)}</section>)}</div>
      <div className="mt-5 flex flex-wrap gap-3"><Button disabled={!resultB.value} onClick={()=>{setA(structuredClone(b));setReferenceSource('reference');setDirty(true);}}>Use candidate as reference</Button><Button disabled={!profileCharacterId||!inventory} onClick={restoreEquipment}>Restore current equipment</Button><Button onClick={()=>{setB(structuredClone(a));setDirty(true);}}>Reset candidate</Button></div>
      <More ref={picker} title="Choose candidate relics" className="mt-6 scroll-mt-4 rounded-[28px] bg-card px-5 py-3 sm:px-7" open={pickerOpen} onToggle={e=>setPickerOpen(e.currentTarget.open)}><section aria-label="Relic candidates"><h3 className="mb-4 text-3xl font-extrabold tracking-tight">Candidate {slot}</h3><Field className="max-w-96">Search candidates<Input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></Field><p className="mt-3 text-muted">{candidates.length} candidates. Page {currentPage+1} of {pages}</p><div className="my-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{candidates.slice(currentPage*24,(currentPage+1)*24).map(r=><button key={r.id} className="flex min-w-0 flex-col items-start rounded-3xl bg-page p-4 text-left transition-colors hover:bg-soft" aria-label={`Use ${r.slot} relic ${r.id} in candidate`} onClick={()=>{setB({...b,[slot]:structuredClone(r)});setDirty(true);setPrecision(precision===inventory!.precision?precision:'unknown');}}><span className="flex w-full justify-between"><RelicIcon image={catalogueItem(r)?`relic/${catalogueItem(r)!.icon}`:null} rarity={r.rarity}/><b>+{r.level}</b></span><strong className="mt-3 leading-tight">{catalogueItem(r)?.name??r.setName}</strong><span className="mt-2 text-2xl leading-none font-bold tabular-nums">{formatMainStat(r)}</span><span className="text-sm text-muted">{r.mainStat}</span><span className="mt-2 text-sm">{r.substats.map(s=>formatStat(s).join(' ')).join(', ')||'No substats'}</span><span className="mt-1 text-xs text-muted">ID {r.id}</span></button>)}</div>{!candidates.length&&<p>No relics match. Change the search or slot.</p>}<div className="mb-3 flex flex-wrap gap-3"><Button disabled={!currentPage} onClick={()=>setPage(currentPage-1)}>Previous candidates</Button><Button disabled={currentPage+1>=pages} onClick={()=>setPage(currentPage+1)}>Next candidates</Button></div></section></More>
    </div>
    <section aria-label="Save candidate" className="mt-8 rounded-[28px] bg-soft p-5 sm:p-7" hidden={!started}><div className="flex flex-wrap items-end gap-3"><Field className="w-full sm:w-80">Build name<Input value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></Field><Button variant="primary" disabled={busy||!storageReady} onClick={()=>void save()}>Save candidate</Button></div><p className="mt-3 text-sm text-muted">Saves both builds in this browser. Nothing changes in game.</p></section>
  </fieldset></section></div><div hidden={!speedVisible}><SpeedWorkspace active={speedVisible} source={speedSource}/></div></>;
}
