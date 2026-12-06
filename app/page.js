'use client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Textarea} from '@/components/ui/textarea';
import {BlurFade} from '@/components/magicui/blur-fade';
import {Spotlight} from '@/components/aceternity/spotlight';
import SlideTextButton from '@/components/kokonutui/slide-text-button';
import {ShineButton} from '@/components/community/shine-button';
import {useEffect, useId, useRef, useState} from 'react';
import {initialLetter, templates, themes, limits, normalizeLetter, decodeLetter, makeShareUrl, makeSealedUrl, parseSealed, openSealed} from '../lib/letter.mjs';

const paths = {
  heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z',
  arrow:'M5 12h14m-6-6 6 6-6 6', back:'M19 12H5m6 6-6-6 6-6',
  link:'M10 13a4 4 0 0 0 6 .4l4-4a4 4 0 0 0-6-6l-2 2m2 6a4 4 0 0 0-6-.4l-4 4a4 4 0 0 0 6 6l2-2',
  copy:'M8 8h12v12H8zM16 8V4H4v12h4', check:'m5 12 4 4L19 6',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  sparkle:'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z',
  pen:'m14 5 5 5M4 20l4-1L21 6l-4-4L4 15z', close:'m6 6 12 12M6 18 18 6',
  lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4m-4 4v2', mail:'M3 5h18v14H3zM3 5l9 8 9-8', restart:'M3 12a9 9 0 1 1 3 7M3 4v8h8',
};
function Icon({name,size=18,...rest}) {return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}><path d={paths[name]}/></svg>}
function Logo(){return <span className="brand"><span className="brand-mark"><Icon name="mail" size={21}/></span>letterly<span className="brand-dot">.</span></span>}
function Envelope(){const uid=useId();return <div className="envelope-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><span className="star star-one">✦</span><span className="star star-two">✧</span><span className="star star-three">✦</span><svg viewBox="0 0 320 230" className="envelope-svg"><defs><linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="var(--paper)"/><stop offset="1" stopColor="var(--env-light)"/></linearGradient><linearGradient id={`${uid}-env`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--env-light)"/><stop offset="1" stopColor="var(--env-dark)"/></linearGradient></defs><g transform="rotate(-8 160 120)"><rect x="54" y="70" width="216" height="139" rx="6" fill="var(--ink)" opacity=".09" transform="translate(4 7)"/><path d="M54 77 160 12 266 77v122H54Z" fill="var(--env-dark)"/><g transform="rotate(9 160 95)"><rect x="85" y="28" width="150" height="151" rx="3" fill={`url(#${uid}-paper)`} stroke="var(--line)"/><text x="160" y="60" fontSize="8" fontFamily="sans-serif" letterSpacing="1" textAnchor="middle" fill="var(--ink)" opacity=".7">СЭТГЭЛИЙН ЗАХИА</text><path d="M120 82h80M112 93h96M126 104h68" stroke="var(--ink)" opacity=".2" strokeWidth="1.5"/><path d="M160 135c-18-11-13-23-4-19l4 3 4-3c9-4 14 8-4 19" fill="var(--accent)" opacity=".8"/></g><rect x="54" y="77" width="212" height="126" rx="5" fill={`url(#${uid}-env)`}/><path d="m55 79 105 78 105-78" fill="var(--env-light)" stroke="var(--env-dark)"/><path d="m55 201 105-81 105 81" fill="var(--env-light)" stroke="var(--env-dark)"/><circle cx="160" cy="144" r="20" fill="var(--accent)"/><circle cx="160" cy="144" r="16" fill="none" stroke="var(--paper)" strokeOpacity=".5"/><path d="M160 151c-12-8-8-15-3-12l3 2 3-2c5-3 9 4-3 12" fill="var(--paper)"/></g></svg></div>}
function Reader({letter, full=false, onClose, onCreate}){
  const [step,setStep]=useState(0);
  const next=()=>setStep(s=>Math.min(3,s+1));
  const prev=()=>setStep(s=>Math.max(0,s-1));
  return <div className={`reader theme-${letter.theme} ${full?'reader-full':''}`}>
    <div className="reader-top"><span>2026 ОНЫ ДУРСАМЖ</span>{onClose?<button type="button" className="icon-btn" aria-label="Урьдчилсан харагдац хаах" onClick={onClose}><Icon name="close"/></button>:<Icon name="sparkle" size={16}/>}</div>
    <div className="story-progress" aria-label={`${step+1}-р хэсэг / 4`}>{[0,1,2,3].map(i=><button key={i} type="button" aria-label={`${i+1}-р хэсэг рүү очих`} aria-current={step===i?'step':undefined} onClick={()=>setStep(i)} className={i<=step?'active':''}/>)}</div>
    <BlurFade className={`story story-${step}`} key={step}>
      {step===0&&<><span className="eyebrow reader-kicker">СЭТГЭЛЭЭСЭЭ ИЛГЭЭВ</span><Envelope/><h2>Чамд зориуллаа,<br/><em>{letter.to.trim()||'найз минь'}.</em></h2><p>Энэ жилийн дурсамжаас чамд зориулсан хэдэн үг.</p><button className="reader-primary" onClick={next}>Захиагаа нээх <Icon name="arrow"/></button><span className="reader-sign">Илгээгч: {letter.from.trim()||'чамайг боддог нэгэн'}</span></>}
      {step===1&&<><span className="eyebrow reader-kicker">01 / ДУРСАХ МӨЧ</span><span className="big-star">✧</span><h2>{letter.title||'Дурсамж дүүрэн нэгэн жил.'}</h2><p>2026 оны хуудсыг эргүүлэхээс өмнө чамд хэлэхийг хүссэн хэдэн үг байна.</p><button className="reader-primary" onClick={next}>Захиа унших <Icon name="arrow"/></button></>}
      {step===2&&<><span className="eyebrow reader-kicker">02 / СЭТГЭЛИЙН ҮГС</span><div className="letter-paper"><span className="paper-date">2026 · АРВАН ХОЁРДУГААР САР</span><h3>{letter.to.trim()||'Найз минь'},</h3><div className="letter-body">{letter.message||'Чиний бичсэн үгс энд харагдана.'}</div><div className="signature">Сэтгэлээсээ,<br/><em>{letter.from.trim()||'Би'}</em></div><Icon name="heart" size={19}/></div><button className="reader-primary" onClick={next}>Бас нэг зүйл <Icon name="arrow"/></button></>}
      {step===3&&<><span className="eyebrow reader-kicker">03 / ШИНЭ БҮЛЭГ</span><div className="year-art">2027<span>✦</span></div><h2>Шинэ оны <em>мэнд хүргэе.</em></h2><p className="wish-text">{letter.wish||'Сайхан бүхэн чамайг олоосой.'}</p><button className="reader-primary" onClick={()=>setStep(0)}><Icon name="restart"/> Дахин унших</button>{onCreate&&<button className="text-btn" onClick={onCreate}>Өөрийн захиа бичих <Icon name="arrow" size={14}/></button>}</>}
    </BlurFade>
    <div className="reader-bottom"><button type="button" onClick={prev} disabled={step===0} aria-label="Өмнөх хэсэг" className="icon-btn"><Icon name="back"/></button><span>0{step+1} / 04</span><button type="button" onClick={next} disabled={step===3} aria-label="Дараах хэсэг" className="icon-btn"><Icon name="arrow"/></button></div>
  </div>
}
function Field({label,name,value,onChange,multiline=false,placeholder,required=false}){return <label className="field"><span className="field-label">{label}{required&&<span className="required"> *</span>}<span className="counter">{value.length}/{limits[name]}</span></span>{multiline?<Textarea name={name} value={value} maxLength={limits[name]} onChange={e=>onChange(name,e.target.value)} placeholder={placeholder} rows={name==='message'?6:3} required={required}/>:<Input name={name} value={value} maxLength={limits[name]} onChange={e=>onChange(name,e.target.value)} placeholder={placeholder} required={required}/>}</label>}

function Unlock({token,onUnlock,onCreate}){
  const [password,setPassword]=useState(''),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  async function unlock(e){e.preventDefault();setBusy(true);setError('');try{const letter=await openSealed(token,password);setPassword('');onUnlock(letter);}catch{setError(!globalThis.crypto?.subtle?'Энэ холбоосыг HTTPS эсвэл localhost дээр нээнэ үү.':'Нууц үг буруу эсвэл холбоос гэмтсэн байна.');}finally{setBusy(false);}}
  return <main className="locked-page theme-rose"><header className="locked-header"><Logo/><span><Icon name="lock" size={14}/> НУУЦЛАЛТАЙ ЗАХИА</span></header><section className="locked-card relative isolate overflow-hidden"><Spotlight/><div className="lock-medallion"><Icon name="lock" size={24}/></div><div className="eyebrow">СЭТГЭЛЭЭСЭЭ · 2026</div><Envelope/><h1>Чамд зориулсан <em>захиа.</em></h1><p>Хэн нэгэн чамд сэтгэлийн үгээ илгээжээ. Тухайн хүний өгсөн нууц үгийг оруулж захиагаа нээгээрэй.</p><form onSubmit={unlock}><label className="field-label" htmlFor="unlock-pass">Нууц үг</label><div className="password-row"><Input id="unlock-pass" type={show?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} maxLength={256} required autoComplete="off"/><Button type="button" className="secondary" onClick={()=>setShow(v=>!v)} aria-label={show?'Нууц үг нуух':'Нууц үг харах'}><Icon name="eye"/></Button></div>{error&&<p className="error" role="alert">{error}</p>}<ShineButton type="submit" className="primary unlock-button" disabled={busy||!password}>{busy?'Нээж байна…':'Захиагаа нээх'}<Icon name="arrow"/></ShineButton></form><div className="lock-caption"><Icon name="lock" size={13}/> Илгээгчийн төхөөрөмж дээр шифрлэсэн</div></section><button className="text-btn" onClick={onCreate}>Өөрийн захиа бичих</button></main>
}

export default function Home(){
  const [letter,setLetter]=useState(initialLetter);
  const [selected,setSelected]=useState('gratitude');
  const [ready,setReady]=useState(false);
  const [shared,setShared]=useState(null);
  const [invalid,setInvalid]=useState(false);
  const [modal,setModal]=useState(null);
  const [shareUrl,setShareUrl]=useState('');
  const [copied,setХуулсан]=useState(false);
  const [storageOK,setStorageOK]=useState(true);
  const [saveDraft,setSaveDraft]=useState(false);
  const [protectedLink,setProtectedLink]=useState(true);
  const [password,setPassword]=useState('');
  const [showPassword,setShowPassword]=useState(false);
  const [sealed,setSealed]=useState(null);
  const [busy,setBusy]=useState(false);
  const [shareError,setShareError]=useState('');
  const [linkProtected,setLinkProtected]=useState(true);
  const dialog=useRef(null);
  useEffect(()=>{
    function readHash(){
      const hash=window.location.hash;
      setInvalid(false);setShared(null);setSealed(null);
      if(hash.startsWith('#sealed=')){try{const token=hash.slice(8);parseSealed(token);setSealed(token);}catch{setInvalid(true);}} else if(hash.startsWith('#letter=')){
        try {setShared(decodeLetter(hash.slice(8)));} catch {setInvalid(true);}
      }
    }
    try {const saved=localStorage.getItem('letterly-draft-v2')||localStorage.getItem('letterly-draft-v1');if(saved){setLetter(normalizeLetter(JSON.parse(saved)));setSelected(null);setSaveDraft(true);}} catch {setStorageOK(false);}
    readHash();setReady(true);
    window.addEventListener('hashchange',readHash);
    return ()=>window.removeEventListener('hashchange',readHash);
  },[]);
  useEffect(()=>{if(ready&&!shared&&!invalid&&!sealed){try{if(saveDraft)localStorage.setItem('letterly-draft-v2',JSON.stringify(letter));else localStorage.removeItem('letterly-draft-v2');localStorage.removeItem('letterly-draft-v1');}catch{setStorageOK(false);}}},[letter,ready,shared,invalid,sealed,saveDraft]);
  useEffect(()=>{const node=dialog.current;if(modal&&node&&!node.open)node.showModal();else if(!modal&&node?.open)node.close();},[modal]);
  const update=(name,value)=>{setLetter(old=>({...old,[name]:value}));if(['title','message','wish'].includes(name))setSelected(null);};
  function applyTemplate(t){setSelected(t.id);setLetter(old=>({...old,title:t.title,message:t.message,wish:t.wish}));}
  function create(){window.history.replaceState(null,'',window.location.pathname+window.location.search);setShared(null);setInvalid(false);setSealed(null);}
  async function share(e){e.preventDefault();if(busy||!letter.to.trim()||!letter.from.trim()||!letter.message.trim())return;setBusy(true);setShareError('');try{const url=protectedLink?await makeSealedUrl(window.location.href,letter,password):makeShareUrl(window.location.href,letter);setShareUrl(url);setLinkProtected(protectedLink);setХуулсан(false);setPassword('');setShowPassword(false);setModal('share');}catch(error){setShareError(!globalThis.crypto?.subtle ? 'Шифрлэхэд HTTPS эсвэл localhost шаардлагатай.' : 'Холбоос үүсгэж чадсангүй.');}finally{setBusy(false);}}
  async function copy(){try{await navigator.clipboard.writeText(shareUrl);setХуулсан(true);}catch{const input=document.getElementById('share-link');input?.focus();input?.select();try{setХуулсан(document.execCommand('copy'));}catch{setХуулсан(false);}}}
  if(!ready)return <main className="loading"><Logo/><p>Түр ачаалж байна…</p></main>;
  if(shared)return <main className={`recipient-page theme-${shared.theme}`}><div className="recipient-brand"><Logo/><span>СЭТГЭЛЭЭСЭЭ</span></div><Reader key={JSON.stringify(shared)} letter={shared} full onCreate={create}/><footer>Зарим үгийг энгийн зурвасаас илүү нандигнамаар байдаг.</footer></main>;
  if(sealed)return <Unlock key={sealed} token={sealed} onUnlock={letter=>{if(window.location.hash==='#sealed='+sealed)setShared(letter);}} onCreate={create}/>;
  if(invalid)return <main className="loading"><Logo/><h1>Захиа нээгдсэнгүй.</h1><p>Холбоос дутуу эсвэл гэмтсэн байж магадгүй.</p><Button className="primary" onClick={create}>Өөрийн захиа бичих <Icon name="arrow"/></Button></main>;
  return <main className="app-shell">
    <header className="header"><div className="header-inner"><Logo/><span className="header-tag"><span/> 2026 ОНЫ ТӨГСГӨЛИЙН ЗАХИА</span><SlideTextButton href="#editor" text="Захиа бичих" hoverText="Эхлэх"/></div></header>
    <section className="intro relative isolate"><Spotlight/><BlurFade className="intro-text relative z-10"><div className="eyebrow intro-kicker"><Icon name="sparkle" size={15}/> СЭТГЭЛЭЭ ИЛЭРХИЙЛЬЕ</div><h1>Хэлж амжаагүй үгээ<br/><em>захиа болго.</em></h1><p>Хэн нэгний энэ жилийг арай илүү дурсамжтай болго. Сэтгэлийн үгээ бичиж, гоёмсог захиа болгон ганц холбоосоор илгээгээрэй.</p><div className="mt-5 flex flex-wrap items-center gap-2 text-xs"><span className="privacy-pill"><Icon name="lock" size={13}/> Нууц үгээр хамгаалах боломжтой</span><span className="privacy-pill"><Icon name="mail" size={13}/> Бүртгэлгүй илгээнэ</span></div></BlurFade><div className="intro-decoration" aria-hidden="true"><span className="stamp">СЭТГЭЛЭЭР<br/>ИЛГЭЭВ<span>2026</span></span><div className="postmark">12 САР<br/>2026</div><span className="post-lines">≋<br/>≋</span></div></section>
    <div className="workspace" id="editor">
      <form className="editor" onSubmit={share}>
        <div className="section-heading"><span className="step-number">01</span><div><h2>Сэтгэлийн үгээ бич.</h2><p>Загвараа сонгоод өөрийн үгээр илэрхийл.</p></div></div>
        <div className="field-label standalone">Юу хэлэхийг хүсэж байна?</div><div className="templates">{templates.map((t,i)=><button type="button" className={`template ${selected===t.id?'selected':''}`} key={t.id} onClick={()=>applyTemplate(t)} aria-pressed={selected===t.id}><Icon name={['heart','sparkle','mail','pen'][i]} size={17}/>{t.name}</button>)}</div><p className="hint">Загвар солиход гарчиг, захиа, ерөөлийн текст солигдоно.</p>
        <div className="two-fields"><Field label="Хэнд" name="to" value={letter.to} onChange={update} placeholder="Хүлээн авагчийн нэр" required/><Field label="Хэнээс" name="from" value={letter.from} onChange={update} placeholder="Чиний нэр" required/></div>
        <Field label="Захианы гарчиг" name="title" value={letter.title} onChange={update} placeholder="Дурсах нэгэн мөч"/>
        <Field label="Сэтгэлийн үг" name="message" value={letter.message} onChange={update} placeholder="Сэтгэлээсээ бичээрэй…" multiline required/>
        <Field label="2027 оны ерөөл" name="wish" value={letter.wish} onChange={update} placeholder="Түүнд юу хүсэж байна вэ?" multiline/>
        <div className="section-heading design-heading"><span className="step-number">02</span><div><h2>Захиагаа чимэглэ.</h2><p>Захианы өнгө аясыг сонго.</p></div></div>
        <div className="theme-picker">{themes.map(t=><button key={t.id} type="button" onClick={()=>update('theme',t.id)} aria-pressed={letter.theme===t.id} className={`theme-option ${letter.theme===t.id?'chosen':''}`}><span className="swatch" style={{background:t.color}}>{letter.theme===t.id&&<Icon name="check" size={18}/>}</span><span>{t.name}</span></button>)}</div>
        <div className="section-heading design-heading"><span className="step-number">03</span><div><h2>Нууцлалаа тохируул.</h2><p>Сэтгэлийн үгээ зөвхөн эзэнд нь хүргэ.</p></div></div>
        <div className="security-panel"><label className="security-toggle"><span className="security-icon"><Icon name="lock" size={20}/></span><span><strong>Нууц үгээр хамгаалах</strong><small>Зөв нууц үгтэй хүн захиаг тайлж уншина.</small></span><input type="checkbox" checked={protectedLink} disabled={busy} onChange={e=>{setProtectedLink(e.target.checked);setPassword('');setShareError('');}}/><span className="switch" aria-hidden="true"/></label>{protectedLink&&<div className="security-fields"><label htmlFor="seal-pass" className="field-label">Нууц үг зохиох</label><div className="password-row"><Input id="seal-pass" type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} minLength={12} maxLength={256} placeholder="Дор хаяж 12 тэмдэгт" required autoComplete="new-password"/><Button type="button" className="secondary" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Нууц үг нуух':'Нууц үг харах'}><Icon name="eye"/></Button></div><p>Хоорондоо хамааралгүй хэдэн үг ашигла. Нууц үгийг холбоосоос тусад нь илгээ. Мартвал сэргээх боломжгүй.</p></div>}{!protectedLink&&<p className="security-warning">Хамгаалалтгүй захиаг холбоостой хүн бүр уншина.</p>}</div>
        <label className="draft-choice"><input type="checkbox" checked={saveDraft} onChange={e=>setSaveDraft(e.target.checked)}/><span>Нооргийг энэ төхөөрөмж дээр хадгалах <small>Хөтөч дээр шифрлэлтгүй хадгална. Анхдагчаар идэвхгүй.</small></span></label>{shareError&&<p className="error" role="alert">{shareError}</p>}
        <div className="editor-actions"><Button type="button" className="secondary" onClick={()=>setModal('preview')}><Icon name="eye"/> Урьдчилан харах</Button><ShineButton type="submit" className="primary" disabled={busy||!letter.to.trim()||!letter.from.trim()||!letter.message.trim()||(protectedLink&&password.length<12)}>{busy?'Шифрлэж байна…':protectedLink?'Шифрлэж холбоос үүсгэх':'Холбоос үүсгэх'} <Icon name="arrow"/></ShineButton></div>
        <div className="draft-note"><Icon name="check" size={14}/>{!storageOK?'Хөтчийн санах ойд хандах эсвэл цэвэрлэх боломжгүй байна.':saveDraft?'Ноорог энэ төхөөрөмж дээр хадгалагдсан.':'Ноорог зөвхөн түр санах ойд байна.'}</div>
      </form>
      <aside className="preview-panel"><div className="preview-heading"><span className="live-dot"/> ШУУД ХАРАГДАЦ <span className="preview-tag">ХҮЛЭЭН АВАГЧИЙН ХАРАГДАЦ</span></div><div className="preview-frame"><Reader letter={letter}/></div><div className="preview-caption"><Icon name="heart" size={15}/> Бяцхан үйлдэл. Мартагдашгүй дурсамж.</div><div className="preview-help">Захиа дөрвөн хэсгээс бүрдэнэ. Хүлээн авагч хэрхэн харахыг энд туршаарай.</div></aside>
    </div>
    <footer className="site-footer"><Logo/><span>2026 оныг дулаахан болгосон хүмүүст зориулав.</span><span>© 2026 LETTERLY</span></footer>
    <dialog ref={dialog} onClose={()=>setModal(null)} onCancel={()=>setModal(null)} className={modal==='preview'?'modal preview-modal':'modal share-modal'}>
      {modal==='preview'&&<Reader letter={letter} full onClose={()=>setModal(null)}/>}
      {modal==='share'&&<div className="share-content"><button className="close-share icon-btn" onClick={()=>setModal(null)} aria-label="Хаах"><Icon name="close"/></button><span className="share-icon"><Icon name="link" size={27}/></span><div className="eyebrow">СЭТГЭЛЭЭСЭЭ</div><h2>Захиа бэлэн боллоо.</h2><p>{letter.to} руу сэтгэлийн үгээ илгээ. {linkProtected?'Захиаг нээхэд нууц үг хэрэгтэй.':'Энэ холбоостой хүн бүр захиаг нээнэ.'}</p><label htmlFor="share-link" className="field-label">Илгээх холбоос</label><div className="copy-row"><Input id="share-link" value={shareUrl} readOnly onFocus={e=>e.target.select()}/><Button className="primary" onClick={copy}><Icon name={copied?'check':'copy'} size={17}/>{copied?'Хуулсан':'Хуулах'}</Button></div><p className="privacy-note">{linkProtected?'Шифрлэсэн захиа холбоос дотор байна. Нууц үгийг тусад нь илгээгээрэй. Нууц үг хадгалагдахгүй, сэргээх боломжгүй.':'Захиа кодчилсон боловч шифрлээгүй. Нууц мэдээлэл бүү оруул.'} Бусдад илгээхийн өмнө HTTPS орчинд байршуул.</p><a className="secondary open-link" href={shareUrl} target="_blank" rel="noopener noreferrer">Хүлээн авагчийн дэлгэц нээх <Icon name="arrow"/></a><span role="status" className="copy-status">{copied?'Холбоос хуулагдлаа.':''}</span></div>}
    </dialog>
  </main>
}
