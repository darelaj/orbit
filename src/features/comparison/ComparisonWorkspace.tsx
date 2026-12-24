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
import {RelicIcon} from '../../app/Equipment';
import {hasCharacterProfile,resolveCharacterProfile} from '../../domain/character-profiles';
import {CharacterArtwork,CharacterIcon} from '../../app/CharacterArtwork';
import {characterArtwork} from '../../domain/character-art';
import './comparison.css';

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
    return <label key={`${group}-${key}`}>{group==='base'?'Character':'Light Cone'} base {key}<input type="number" min="0" max="1000000" step="any" value={Number.isFinite(value)?value:''} onChange={e=>editProfile({...profile,[group]:{...profile[group],[key]:e.target.value===''?NaN:Number(e.target.value)}})}/></label>;
  }
  function slotsFor(loadout:Loadout,other:Loadout,editable:boolean){return <div className="comparison-slots">{inventorySlots.map(s=>{const relic=loadout[s];const item=relic&&catalogueItem(relic);const changed=editable&&relic?.id!==other[s]?.id;return <div key={s} className={`comparison-slot${editable&&pickerOpen&&s===slot?' selected':''}${changed?' changed':''}`}>{relic?<RelicIcon image={item?`relic/${item.icon}`:null} rarity={relic.rarity}/>:<span className="relic-icon"/>}<div className="slot-relic"><strong>{s}</strong><span>{relic?item?.name??relic.setName:'Empty slot'}</span>{relic&&<small>{relic.mainStat} {formatMainStat(relic)}</small>}{changed&&<small className="slot-changed">Changed</small>}</div>{editable&&<div className="slot-actions"><button aria-label={`Choose ${s}`} onClick={()=>{setSlot(s);setPage(0);setPickerOpen(true);requestAnimationFrame(()=>picker.current?.scrollIntoView?.());}}>Choose</button><button disabled={!relic} onClick={()=>{const next={...b};delete next[s];setB(next);setDirty(true);}} aria-label={`Clear candidate ${s}`}>Clear</button></div>}</div>;})}</div>;}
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
  const deltaClass=(value:number)=>rounded(value)>0?'delta-up':rounded(value)<0?'delta-down':undefined;
  return <><div hidden={speedVisible}><section className="comparison-workspace" aria-labelledby="comparison-heading"><fieldset className="build-controls" disabled={busy} aria-label="Build workspace controls">
    <h2 id="comparison-heading" className="sr-only">{optimizerVisible?'Optimize this character':'Review your build'}</h2>
    <div className="build-layout"><aside className="build-rail" aria-label="Character and profile">
    <h3>Your characters</h3>
    {!inventory?<p>Import an inventory to pick a character, or enter your own numbers under Base stats.</p>:!inventory.characters.length?<p>This import has no character list. Scan again, or enter your own numbers under Base stats.</p>:<>
      {inventory.characters.length>8&&<label className="roster-search">Search characters<input type="search" value={rosterSearch} onChange={e=>setRosterSearch(e.target.value)}/></label>}
      <div className="roster" role="group" aria-label="Your characters">{roster.map(c=><button key={c.id} aria-pressed={c.id===owner} onClick={()=>chooseCharacter(c.id)}><CharacterIcon id={c.id} name={c.name}/><span>{formName(c)}</span></button>)}</div>
      {!roster.length&&<p>No character matches this search.</p>}
    </>}
    {selectedCharacter&&<details className="character-setup" open={setupOpen} onToggle={e=>setSetupOpen(e.currentTarget.open)}><summary>Set up {formName(selectedCharacter)}</summary>
      <p>{selectedCharacter.progression?.level?`Level ${selectedCharacter.progression.level}`:'Level unknown'}{selectedCharacter.progression?.path?`, ${selectedCharacter.progression.path}`:''}</p>
      {hasCharacterProfile(owner)?<><label>Light Cone<select value={coneChoice} onChange={e=>{setConeChoice(e.target.value);setPendingInit(null);}}><option value="equipped">Equipped: {inventory?.lightCones.find(c=>c.location===owner)?.name??'unknown'}</option><option value="none">No Light Cone</option>{inventory?.lightCones.filter(c=>c.location!==owner).map(c=><option key={c.uid} value={`owned:${c.uid}`}>{c.name}{c.level?`, level ${c.level}`:''}</option>)}</select></label>
        <button className="primary" disabled={busy} onClick={()=>initialize(true)}>Load character</button><p>Uses Orbit's data for base stats and your unlocked Traces.</p></>:<p>Orbit has no stat data for this character yet.</p>}
      <button disabled={busy} onClick={()=>initialize(false)}>Enter stats manually</button></details>}
    <details className="comparison-profile"><summary>Base stats</summary><p>{profile.origin?profile.origin.mode==='edited'?'From Orbit’s data, edited by you.':'From Orbit’s data.':'Entered by you.'}</p><label>Character/profile name<input value={profile.name} maxLength={100} onChange={e=>editProfile({...profile,name:e.target.value})}/></label><p>White numbers from the in-game stats page, without relics.{profile.origin?' Unlocked Traces, CRIT and energy regeneration are already included.':''}</p><div className="comparison-fields">{(['HP','ATK','DEF','SPD'] as const).map(k=>numberInput('base',k))}{(['HP','ATK','DEF'] as const).map(k=>numberInput('cone',k))}</div><details><summary>Extra stats</summary><p>Add Traces or other bonuses. Percent stats use percentage points.</p><div className="comparison-fields">{statKeys.map(k=><label key={k}>{statLabel(k)} correction<input type="number" min="-1000000" max="1000000" step="any" value={Number.isFinite(profile.corrections[k]??0)?profile.corrections[k]??0:''} onChange={e=>editProfile({...profile,corrections:{...profile.corrections,[k]:e.target.value===''?NaN:Number(e.target.value)}})}/></label>)}</div></details></details>
    <details><summary>What is counted</summary><p>Counted: base stats, relics, always-on set bonuses and unlocked stat Traces. Not counted: conditional effects, major Traces, Eidolons, Light Cone passives and combat buffs. Empty slots add nothing.</p><p>Relic values: {precision==='ocr'?'read from the screen, without hidden SPD decimals':precision==='packet'?'exact decimals':'unknown precision'}.</p>{profile.origin&&<><p className="profile-provenance">Character {profile.origin.characterId}, game data {profile.origin.cataloguePin}</p>{profile.origin.notes.map(note=><p key={note}>{note}</p>)}</>}</details>
    <details><summary>Saved builds and backups</summary><section aria-label="Saved comparisons"><p>{saved.length?`${saved.length} of 20 saved.`:'No saved builds yet.'} Saving under the same name replaces that build. This backup does not include your inventory.</p><div className="comparison-toolbar">{saved.map(s=><button key={s.name} onClick={()=>requestPair({pair:s,source:'saved'})}>Load {s.name}</button>)}<button disabled={busy||!saved.length} onClick={download}>Download builds backup</button><label className="file-button">Restore builds backup<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{void readBackup(e.target.files?.[0]);e.target.value='';}}/></label></div>{pending&&<div className="notice"><p>Replace your saved builds with the {pending.length} in this file? The build you are editing stays open.</p><button disabled={busy} onClick={()=>void replaceSaved()}>Replace saved builds</button><button disabled={busy} onClick={()=>setPending(null)}>Cancel restore</button></div>}</section></details>
    </aside><div className="build-main">
    {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
    {pendingInit&&<section aria-label="Unsaved build changes" className="notice"><p>You have unsaved changes. Save them before switching? Discarding does not affect saved builds.</p><label>Draft name<input value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></label><div className="comparison-toolbar"><button disabled={busy||!storageReady} onClick={()=>void saveAndSwitch()}>Save draft</button><button disabled={busy} onClick={()=>applyPair(pendingInit)}>Discard changes</button><button disabled={busy} onClick={()=>{setPendingInit(null);setOwner(profileCharacterId??'');setMessage('Kept your current draft.');}}>Cancel switch</button></div></section>}
    <div className="build-summary">
      {profileCharacterId&&<div className="summary-art"><CharacterArtwork id={profileCharacterId} alt={`${characterName} artwork for the selected profile`}/></div>}
      <div className="summary-body">{started?<div><h3 className="summary-name">{characterName||profile.name||'Manual profile'}</h3><p className="muted">{profile.origin?profile.origin.mode==='edited'?'Edited stats':'Stats from Orbit’s data':'Stats entered by you'}</p></div>:<div><h3 className="summary-name">Choose a character to begin</h3><p className="muted">{inventory?'Pick someone and load them. Their equipped relics become the current build.':'Import an inventory first, or enter your own numbers under Base stats.'}</p>{!inventory&&<a href="#inventory">Go to Inventory</a>}</div>}
    <section aria-label="Current build assessment" className="build-assessment" hidden={!started&&!error}><h3>{referenceTitle} · {assessment?.equipment.filledCount??assessEquipment(a).filledCount}/6 slots</h3><p>{!resultA.value?'Profile incomplete':assessment?.targets.status==='met'?'Targets met':assessment?.targets.status==='below'?'Below target':'No targets selected'}</p>{!resultA.value&&<p>{resultA.error}</p>}{assessmentError&&<p role="alert">{assessmentError}</p>}{assessment?.targets.gaps.map(g=><p key={g.stat}>{statLabel(g.stat)}: {String(g.actual)} {g.met?'meets':g.gap<0?'<':'>'} {g.met?`target range (${g.minimum??'no minimum'} to ${g.maximum??'no maximum'})`:String(g.gap<0?g.minimum:g.maximum)}{!g.met&&` · gap ${String(g.gap)}`}</p>)}{assessment?.warnings.map(w=><p key={w}>{w}</p>)}{!optimizerVisible&&<button className="primary" disabled={!resultA.value||!inventory} onClick={()=>{location.hash='optimizer';}}>Find upgrades</button>}</section>
    </div></div>
    <div hidden={!optimizerVisible}><OptimizerWorkspace active={optimizerVisible} inventory={inventory} profile={profile} current={a} goal={goal} onGoalChange={changeGoal} onApply={loadout=>{setB(loadout);setDirty(true);setPrecision(inventory?.precision===precision?precision:Object.values(a).some(Boolean)?'unknown':inventory?.precision??'unknown');setMessage('Build copied to Candidate. Your current build is unchanged.');location.hash='comparison';}}/></div>
    <div hidden={optimizerVisible||!started}><div className="comparison-toolbar"><button disabled={!resultB.value} onClick={()=>{setA(structuredClone(b));setReferenceSource('reference');setDirty(true);}}>Use candidate as reference</button><button disabled={!profileCharacterId||!inventory} onClick={restoreEquipment}>Restore current equipment</button><button onClick={()=>{setB(structuredClone(a));setDirty(true);}}>Reset candidate</button></div>
      {referenceTitle!=='Current build'&&<p>{referenceTitle} is a saved copy, not what is equipped in game now.</p>}
      <section aria-label="Stat comparison"><h3>What changes?</h3>{!resultA.value||!resultB.value?<p>{resultA.error||resultB.error}</p>:<>
        {(!assessEquipment(a).complete||!assessEquipment(b).complete)&&<p>Some slots are empty, so these totals are partial.</p>}
        <p>Changed slots: {inventorySlots.filter(s=>a[s]?.id!==b[s]?.id).join(', ')||'none'}.</p>
        {candidateAssessment&&<div aria-label="Candidate target status"><p>Candidate: {candidateAssessment.targets.status==='met'?'Targets met':candidateAssessment.targets.status==='below'?'Below target':'No targets selected'}</p>{candidateAssessment.targets.gaps.filter(g=>!g.met).map(g=><p key={g.stat}>{statLabel(g.stat)}: {String(g.actual)} {g.gap<0?'<':'>'} {String(g.gap<0?g.minimum:g.maximum)}</p>)}{candidateAssessment.warnings.map(w=><p key={w}>{w}</p>)}</div>}
        <button aria-expanded={allStats} onClick={()=>setAllStats(!allStats)}>{allStats?'Key stats':'All stats'}</button>
        <div className="comparison-ledger" tabIndex={0} role="region" aria-label="Comparison values"><table><thead><tr><th>Stat</th><th>{referenceTitle}</th><th>Candidate</th><th>Change</th></tr></thead><tbody>
          {(allStats||goal.options.objective==='cv')&&<tr><th>Build CV</th><td>{objectiveScore(resultA.value.totals,'cv').toFixed(3)}</td><td>{objectiveScore(resultB.value.totals,'cv').toFixed(3)}</td><td className={deltaClass(objectiveScore(resultB.value.totals,'cv')-objectiveScore(resultA.value.totals,'cv'))}>{signed(objectiveScore(resultB.value.totals,'cv')-objectiveScore(resultA.value.totals,'cv'))}</td></tr>}
          {statKeys.filter(k=>!['HP_','ATK_','DEF_','SPD_'].includes(k)&&(allStats||important.has(k))).map(k=>{const av=resultA.value!.totals[k],bv=resultB.value!.totals[k];return <tr key={k}><th>{statLabel(k)}</th><td>{av.toFixed(3)}</td><td>{bv.toFixed(3)}</td><td className={deltaClass(bv-av)}>{signed(bv-av)}</td></tr>;})}
        </tbody></table></div>
        <details><summary>Set effects</summary>{([['Reference',resultA.value],['Candidate',resultB.value]] as const).map(([side,value])=><div key={side}><h4>{side}</h4>{value.activeSets.map(s=><p key={`${s.id}-${s.pieces}`}>{s.name} · {s.pieces} pieces<br/>{s.description}<br/>Counted: {s.applied.join(', ')||'nothing, this effect is conditional'}.</p>)}{value.warnings.map(w=><p key={w}>{w}</p>)}</div>)}</details>
      </>}</section>
      <div className="comparison-loadouts"><section aria-label={referenceTitle}><h3>{referenceTitle}</h3>{slotsFor(a,b,false)}</section><section aria-label="Candidate"><h3>Candidate</h3>{slotsFor(b,a,true)}</section></div>
      <details ref={picker} open={pickerOpen} onToggle={e=>setPickerOpen(e.currentTarget.open)}><summary>Choose candidate relics</summary><section aria-label="Relic candidates"><h3>Candidate · {slot}</h3><label>Search candidates<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label><p>{candidates.length} candidates · Page {currentPage+1} of {pages}</p><div className="comparison-candidates">{candidates.slice(currentPage*24,(currentPage+1)*24).map(r=><button key={r.id} aria-label={`Use ${r.slot} relic ${r.id} in candidate`} onClick={()=>{setB({...b,[slot]:structuredClone(r)});setDirty(true);setPrecision(precision===inventory!.precision?precision:'unknown');}}><RelicIcon image={catalogueItem(r)?`relic/${catalogueItem(r)!.icon}`:null} rarity={r.rarity}/><span>{catalogueItem(r)?.name??r.setName}<br/>{r.mainStat} {formatMainStat(r)} <small>+{r.level} · {r.substats.map(s=>formatStat(s).join(' ')).join(', ')||'no substats'}</small><small>ID {r.id}</small></span></button>)}</div>{!candidates.length&&<p>No relics match. Change the search or slot.</p>}<div className="comparison-toolbar"><button disabled={!currentPage} onClick={()=>setPage(currentPage-1)}>Previous candidates</button><button disabled={currentPage+1>=pages} onClick={()=>setPage(currentPage+1)}>Next candidates</button></div></section></details>
    </div>
    <section aria-label="Save candidate" className="save-candidate" hidden={!started}><div className="comparison-toolbar"><label>Build name<input value={name} maxLength={100} onChange={e=>setName(e.target.value)}/></label><button disabled={busy||!storageReady} onClick={()=>void save()}>Save candidate</button></div><p>Saves both builds in this browser. Nothing changes in game.</p></section>
    </div></div>
  </fieldset></section></div><div hidden={!speedVisible}><SpeedWorkspace active={speedVisible} source={speedSource}/></div></>;
}
