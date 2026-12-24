import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Field, Switch } from '../../components/ui.jsx';
import { DAYS, ZONES, readImage } from '../../lib/format.js';
import { PhotoCards, PhotoPreview } from '../../components/biz-cfg/prof-photos.jsx';
import { useBiz } from './BizLayout.jsx';

const COUNTRIES = ['España', 'México', 'Colombia', 'Argentina', 'Chile', 'Perú', 'Venezuela', 'Ecuador', 'Uruguay', 'Paraguay', 'Bolivia', 'Panamá', 'Costa Rica', 'República Dominicana', 'Guatemala', 'Estados Unidos', 'Otro'];
const SOCN = [['ig', 'Instagram'], ['fb', 'Facebook'], ['tt', 'TikTok'], ['x', 'X (Twitter)'], ['yt', 'YouTube'], ['wa', 'WhatsApp (número)'], ['li', 'LinkedIn']];
const AMEN = ['Wi-Fi', 'Aire acondicionado', 'Estacionamiento', 'Acceso para silla de ruedas', 'Pet friendly', 'Café y bebidas', 'Pago con tarjeta'];
const TAGS = ['Cabello', 'Uñas', 'Facial', 'Barbería', 'Masajes', 'Odontología', 'Medicina general', 'Fisioterapia', 'Psicología', 'Nutrición'];
const LOCMSG = 'Este local prefiere no mostrar su ubicación en el mapa. Comunícate con el local si deseas más información, como la dirección exacta y cómo llegar.';

const okUrl = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const okMaps = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co)$/i.test(x.hostname) && (/maps/i.test(x.hostname + x.pathname) || /goo\.gl|g\.co/i.test(x.hostname));
  } catch { return false; }
};
const socOk = (k, v) => {
  if (/^https?:\/\//i.test(v)) return okUrl(v);
  const x = v.replace(/^@/, '');
  return k === 'wa' ? /^\d{7,15}$/.test(x) : /^[\w.-]{1,60}$/.test(x);
};
const init = (p) => ({ ...JSON.parse(JSON.stringify(p)), otherLinks: (p.otherLinks || []).map((o) => ({ ...o })) });

export default function Profile() {
  const { toast, confirm } = useApp();
  const { profile, setProfile } = useBiz();
  const [P, setP] = useState(() => init(profile));
  const [am, setAm] = useState('');
  const set = (k) => (e) => setP({ ...P, [k]: e.target.value });
  const t = (v) => String(v || '').trim();

  // Mismas validaciones que el prototipo, antes de pedir confirmación
  const validate = () => {
    if (!t(P.name)) return 'El nombre del negocio es obligatorio';
    if (t(P.email) && !/^\S+@\S+\.\S+$/.test(t(P.email))) return 'El correo del negocio no es válido';
    if (t(P.mapsUrl) && !okMaps(t(P.mapsUrl))) return 'El enlace de Google Maps no es válido. Usa el enlace de Compartir de Google Maps';
    if (t(P.website) && !okUrl(t(P.website)) && !/^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(t(P.website))) return 'El sitio web no es válido';
    const bad = P.hours.findIndex((h) => h.open && (!h.opensAt || !h.closesAt || h.closesAt <= h.opensAt));
    if (bad >= 0) return `Revisa el horario del ${DAYS[bad].toLowerCase()}`;
    for (const [k, l] of SOCN) { const v = t(P.socials[k]); if (v && !socOk(k, v)) return `Revisa el dato de ${l}`; }
    for (const o of P.otherLinks) {
      const n = t(o.n), u = t(o.u);
      if (!n && !u) continue;
      if (!n) return 'Escribe el nombre de la otra red';
      if (!okUrl(u)) return `El enlace de ${n} debe empezar con https://`;
    }
    return '';
  };

  const save = async () => {
    const err = validate();
    if (err) return toast(err);
    if (!(await confirm('Guardar cambios del perfil', 'Se actualizará la página pública de tu negocio.', { ok: 'Sí, guardar', neutral: true }))) return;
    try {
      const socials = {};
      SOCN.forEach(([k]) => { if (t(P.socials[k])) socials[k] = t(P.socials[k]); });
      const otherLinks = P.otherLinks.map((o) => ({ n: t(o.n), u: t(o.u) })).filter((o) => o.n || o.u);
      const { name, tagline, description, tags, address, city, zone, country, phone, email, website, mapsUrl, showLocation, amenities, hours } = P;
      const up = await api.patch('/biz/profile', {
        name: t(name), tagline: t(tagline), description: t(description), tags, address: t(address), city: t(city), zone, country,
        phone: t(phone), email: t(email), website: t(website), mapsUrl: t(mapsUrl), showLocation, amenities, socials, otherLinks, hours,
      });
      setProfile(up);
      setP(init(up));
      toast('Perfil guardado');
    } catch (e) { toast(e.message); }
  };

  const upImg = async (k, max, f) => {
    if (!f) return;
    try {
      const images = await api.put('/biz/profile/images', { key: k, url: await readImage(f, max) });
      setProfile({ ...profile, images });
      setP((x) => ({ ...x, images }));
      toast('Foto actualizada');
    } catch (ex) { toast(ex.message); }
  };
  const delImg = async (k) => {
    if (!(await confirm('Quitar foto', 'Se quitará esta foto de tu página.', { ok: 'Sí, quitar' }))) return;
    try {
      const images = await api.put('/biz/profile/images', { key: k, url: null });
      setProfile({ ...profile, images });
      setP((x) => ({ ...x, images }));
      toast('Foto eliminada');
    } catch (ex) { toast(ex.message); }
  };

  const togAm = (a) => setP({ ...P, amenities: P.amenities.includes(a) ? P.amenities.filter((x) => x !== a) : [...P.amenities, a] });
  const addAm = () => {
    const v = am.trim();
    if (!v) return toast('Escribe la comodidad que quieres añadir');
    if (v.length > 40) return toast('Máximo 40 caracteres');
    if (P.amenities.some((x) => x.toLowerCase() === v.toLowerCase())) return toast('Esa comodidad ya está en la lista');
    setP({ ...P, amenities: [...P.amenities, v] });
    setAm('');
    toast('Comodidad añadida');
  };
  const allAm = [...AMEN, ...P.amenities.filter((a) => !AMEN.includes(a))];

  const addOtr = () => {
    if (P.otherLinks.length >= 8) return toast('Máximo 8 redes adicionales');
    setP((x) => ({ ...x, otherLinks: [...x.otherLinks, { n: '', u: '' }] }));
    setTimeout(() => document.getElementById(`on${P.otherLinks.length}`)?.focus(), 40);
  };
  const setOtr = (i, k, v) => setP({ ...P, otherLinks: P.otherLinks.map((o, j) => (j === i ? { ...o, [k]: v } : o)) });
  const setHour = (i, k, v) => setP({ ...P, hours: P.hours.map((h, j) => (j === i ? { ...h, [k]: v } : h)) });
  const locOn = P.showLocation !== false;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">Perfil del negocio</h1><p className="text-sm text-muted">Esta información se muestra en tu <Link to={`/n/${profile.slug}`} className="font-medium text-bt underline">página pública</Link>.</p></div>
        <button onClick={save} className="btn-primary">Guardar cambios</button>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card space-y-3">
          <h2 className="font-semibold">Información general</h2>
          <Field label="Nombre del negocio" id="pfn"><input id="pfn" className="field" value={P.name} onChange={set('name')} /></Field>
          <Field label="Frase corta o especialidad" id="pft"><input id="pft" className="field" placeholder="Ej. Cabello, uñas y facial" value={P.tagline} onChange={set('tagline')} /></Field>
          <Field label="Descripción" id="pfd"><textarea id="pfd" rows={4} className="field resize-y" placeholder="Cuenta qué hace especial a tu negocio" value={P.description} onChange={set('description')} /></Field>
          <div>
            <span className="label">Categorías en el buscador</span>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((x) => { const on = P.tags.includes(x); return <button key={x} onClick={() => setP({ ...P, tags: on ? P.tags.filter((y) => y !== x) : [...P.tags, x] })} aria-pressed={on} className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`}>{x}</button>; })}
            </div>
          </div>
        </div>

        <div className="card space-y-3">
          <h2 className="font-semibold">Contacto y ubicación</h2>
          <div className="rounded-xl border border-line p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">Mostrar la ubicación del local</p>
                <p className="text-xs text-muted">{locOn ? 'Tus clientes ven la dirección y el mapa en tu página.' : 'Tus clientes verán un aviso para que se comuniquen contigo si quieren saber dónde estás.'}</p>
              </div>
              <Switch on={locOn} onChange={(v) => setP((x) => ({ ...x, showLocation: v }))} label="Mostrar la ubicación del local a los clientes" />
            </div>
            {!locOn && <p className="mt-2 rounded-lg bg-soft p-2 text-xs text-muted" role="note">Aviso que verá el cliente: "{LOCMSG}"</p>}
            <p className="mt-2 text-xs text-muted">Se aplica al guardar los cambios. Tu dirección se conserva aunque no se muestre.</p>
          </div>
          <Field label="Dirección" id="pfa"><input id="pfa" className="field" value={P.address} onChange={set('address')} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ciudad" id="pfc"><input id="pfc" className="field" value={P.city} onChange={set('city')} /></Field>
            <Field label="Zona" id="pfz"><select id="pfz" className="field" value={P.zone} onChange={set('zone')}><option value="">Sin zona</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select></Field>
          </div>
          <div>
            <Field label="Enlace de Google Maps" id="pfm"><input id="pfm" type="url" className="field" placeholder="https://maps.app.goo.gl/..." value={P.mapsUrl} onChange={set('mapsUrl')} /></Field>
            <p className="mt-1 text-xs text-muted">En Google Maps busca tu negocio, toca Compartir y pega el enlace. Tus clientes lo usarán en "Cómo llegar".</p>
            {P.mapsUrl && okMaps(P.mapsUrl.trim()) && <a href={P.mapsUrl.trim()} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-medium text-bt underline">Probar enlace</a>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Teléfono" id="pfp"><input id="pfp" type="tel" className="field" placeholder="+34 600 000 000" value={P.phone} onChange={set('phone')} /></Field>
            <Field label="Correo" id="pfe"><input id="pfe" type="email" className="field" placeholder="hola@negocio.com" value={P.email} onChange={set('email')} /></Field>
          </div>
          <Field label="Sitio web" id="pfw"><input id="pfw" className="field" placeholder="https://" value={P.website} onChange={set('website')} /></Field>
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="font-semibold">Redes sociales</h2>
        <p className="text-sm text-muted">Escribe el usuario (@usuario) o el enlace completo.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SOCN.map(([k, l]) => <Field key={k} label={l} id={`s_${k}`}><input id={`s_${k}`} className="field" placeholder={k === 'wa' ? '34600123456' : '@usuario'} value={P.socials[k] || ''} onChange={(e) => setP({ ...P, socials: { ...P.socials, [k]: e.target.value } })} /></Field>)}
        </div>
        <h3 className="mt-5 text-sm font-semibold">Otras redes</h3>
        <div className="mt-2 space-y-2">
          {P.otherLinks.length ? P.otherLinks.map((o, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input id={`on${i}`} value={o.n} onChange={(e) => setOtr(i, 'n', e.target.value)} maxLength={30} placeholder="Nombre de la red (ej. Pinterest)" aria-label="Nombre de la red" className="field sm:!w-56" />
              <input value={o.u} onChange={(e) => setOtr(i, 'u', e.target.value)} placeholder="https://..." aria-label="Enlace de la red" className="field min-w-0 flex-1" />
              <button onClick={() => setP({ ...P, otherLinks: P.otherLinks.filter((_, j) => j !== i) })} aria-label={`Quitar red ${i + 1}`} className="grid h-9 w-9 place-items-center rounded-full border border-line text-bad transition hover:bg-soft">✕</button>
            </div>
          )) : <p className="text-sm text-muted">Aún no agregaste otras redes.</p>}
        </div>
        <button onClick={addOtr} className="btn-ghost mt-3">+ Añadir otra red</button>
      </div>

      <div className="card mt-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-semibold">Horario de atención</h2><p className="text-sm text-muted">Tus clientes verán el horario indicando el país.</p></div>
          <Field label="País del horario" id="pfco"><select id="pfco" className="field !w-auto" value={P.country} onChange={set('country')}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <div className="mt-3 grid gap-2 xl:grid-cols-2">
          {P.hours.map((h, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-2 sm:flex-nowrap">
              <label className="flex w-full shrink-0 sm:w-28 items-center gap-2 text-sm"><input type="checkbox" checked={h.open} onChange={(e) => setHour(i, 'open', e.target.checked)} className="h-4 w-4 accent-[#4233CE]" />{DAYS[i]}</label>
              <input type="time" value={h.opensAt} aria-label={`Apertura ${DAYS[i]}`} onChange={(e) => setHour(i, 'opensAt', e.target.value)} className="field min-w-0 flex-1 !py-1.5" />
              <span className="text-muted">a</span>
              <input type="time" value={h.closesAt} aria-label={`Cierre ${DAYS[i]}`} onChange={(e) => setHour(i, 'closesAt', e.target.value)} className="field min-w-0 flex-1 !py-1.5" />
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="font-semibold">Comodidades</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {allAm.map((a) => {
            const on = P.amenities.includes(a), cu = !AMEN.includes(a);
            return (
              <span key={a} className={`inline-flex items-center rounded-full border text-sm transition ${on ? 'border-brand bg-soft' : 'border-line hover:border-accent'}`}>
                <button onClick={() => togAm(a)} aria-pressed={on} className="rounded-full px-3 py-1.5">{a}</button>
                {cu && <button onClick={() => togAm(a)} aria-label={`Quitar ${a}`} className="mr-1 grid h-6 w-6 place-items-center rounded-full text-xs text-muted hover:bg-line">✕</button>}
              </span>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={am} onChange={(e) => setAm(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addAm()} maxLength={40} placeholder="Otra comodidad (ej. Sala de espera)" aria-label="Otra comodidad" className="field sm:!w-72" />
          <button onClick={addAm} className="btn-ghost">+ Añadir</button>
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="font-semibold">Fotos</h2>
        <p className="text-sm text-muted">JPG o PNG, máximo 8 MB (se optimizan al subirlas). Se aplican al instante en tu página.</p>
        <PhotoCards images={P.images} onUpload={upImg} onRemove={delImg} />
        <PhotoPreview images={P.images} colors={profile.colors} name={P.name} tagline={P.tagline} rating={profile.rating} />
      </div>
    </>
  );
}
