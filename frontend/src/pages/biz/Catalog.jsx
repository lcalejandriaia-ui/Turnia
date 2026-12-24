import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Avatar, Empty, Field, Filters, Modal, Spinner, Switch, Table, usePaged } from '../../components/ui.jsx';
import { CURRENCIES, money, toBase } from '../../lib/format.js';
import ServiceForm, { PriceH, dcTag, hasDc } from '../../components/biz-cfg/cat-ServiceForm.jsx';
import StaffDelete from '../../components/biz-cfg/cat-StaffDelete.jsx';
import { useBiz } from './BizLayout.jsx';

export default function Catalog() {
  const { toast, confirm, offerUndo } = useApp();
  const { cur } = useBiz();
  const [c, setC] = useState(null);
  const [form, setForm] = useState(null); // 'svc' | 'staff' | 'cat' | 'addon'
  const [F, setF] = useState({ q: '', c: '' });
  const [delPro, setDelPro] = useState(null);

  const load = () => api.get('/biz/catalog').then(setC).catch((e) => toast(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line

  const svcs = (c?.services || []).filter((s) => (!F.c || s.category === F.c) && (!F.q || s.name.toLowerCase().includes(F.q.toLowerCase())));
  const { slice, pager } = usePaged(svcs);
  if (!c) return <Spinner />;

  const toggleOnline = async (s) => {
    await api.patch(`/biz/services/${s.id}`, { online: !s.online });
    toast(!s.online ? 'Servicio visible en línea' : 'Servicio oculto en línea');
    load();
  };
  const delSvc = async (s) => {
    if (!(await confirm('Eliminar servicio', `Se eliminará "${s.name}" del catálogo y de las reservas en línea. El historial de citas se conserva.`))) return;
    await api.del(`/biz/services/${s.id}`);
    load();
    offerUndo(`Servicio eliminado: ${s.name}`, async () => { await api.post(`/biz/services/${s.id}/restore`); load(); });
  };
  const delCat = async (k) => {
    if (!(await confirm('Eliminar categoría', `Se eliminará la categoría "${k.name}"${k.count ? ` y sus ${k.count} servicio(s) del catálogo` : ''}. El historial de citas se conserva.`))) return;
    try { await api.del(`/biz/categories/${k.id}`); toast('Categoría eliminada'); load(); } catch (e) { toast(e.message); }
  };
  const delStaff = (s) => {
    if (c.staff.length <= 1) return confirm('No se puede eliminar', 'Debe quedar al menos un profesional en el equipo.', { ok: 'Entendido', neutral: true });
    setDelPro(s);
  };
  const delAddon = async (a) => {
    if (!(await confirm('Eliminar extra', `Se eliminará el extra "${a.name}".`))) return;
    await api.del(`/biz/addons/${a.id}`);
    load();
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Catálogo y equipo</h1>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Categorías ({c.categories.length})</h2><button onClick={() => setForm('cat')} className="btn-primary">+ Añadir categoría</button></div>
      <div className="mt-3 flex flex-wrap gap-2">
        {c.categories.map((k) => (
          <span key={k.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-4 pr-1 text-sm">{k.name} <span className="text-muted">{k.count}</span><button onClick={() => delCat(k)} aria-label={`Eliminar categoría ${k.name}`} className="grid h-7 w-7 place-items-center rounded-full text-bad hover:bg-soft">✕</button></span>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Servicios ({c.services.length})</h2><button onClick={() => setForm('svc')} className="btn-primary">+ Añadir servicio</button></div>
      <div className="mt-3">
        <Filters count={(F.q ? 1 : 0) + (F.c ? 1 : 0)} onClear={() => setF({ q: '', c: '' })}>
          <div className="sm:col-span-2"><label className="label" htmlFor="fq">Buscar</label><input id="fq" className="field" placeholder="Nombre del servicio" value={F.q} onChange={(e) => setF({ ...F, q: e.target.value })} /></div>
          <div><label className="label" htmlFor="fc">Categoría</label><select id="fc" className="field" value={F.c} onChange={(e) => setF({ ...F, c: e.target.value })}><option value="">Todas</option>{c.categories.map((k) => <option key={k.id}>{k.name}</option>)}</select></div>
        </Filters>
        {svcs.length ? (
          <>
            <Table min="min-w-[960px]" head={['Servicio', 'Categoría', 'Duración', 'Descanso', 'Equipo', 'Precio', 'En línea', '']} rows={slice.map((s) => [
              <span key="n" className={`block ${hasDc(s) ? 'border-l-4 !border-l-[#E8742C] pl-3' : ''} ${s.online ? '' : 'opacity-60'}`}><b className="font-medium">{s.name}</b>{s.description && <span className="block text-xs text-muted">{s.description}</span>}{hasDc(s) && <span className="block text-xs font-medium text-wt">Oferta {dcTag(s, cur)}{s.discountNote ? `, ${s.discountNote}` : ''}</span>}</span>,
              <span key="c" className="rounded-full bg-soft px-2.5 py-1 text-xs font-medium">{s.category}</span>,
              `${s.durationMin} min`,
              `${s.bufferMin} min`,
              `${s.staffIds.length ? s.staffIds.filter((id) => c.staff.some((p) => p.id === id)).length : c.staff.length} prof.`,
              <b key="p"><PriceH s={s} cur={cur} /></b>,
              <Switch key="o" on={s.online} onChange={() => toggleOnline(s)} label={`Visible en reservas en línea para ${s.name}`} />,
              <span key="a" className="flex gap-2"><button onClick={() => setForm({ svc: s })} aria-label={`Editar ${s.name}`} className="btn-ghost !px-3 !py-1.5">Editar</button><button onClick={() => delSvc(s)} aria-label={`Eliminar ${s.name}`} className="btn-ghost !px-3 !py-1.5 text-bad">Eliminar</button></span>,
            ])} />
            {pager}
          </>
        ) : <Empty>No hay servicios con esos filtros.</Empty>}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Extras ({c.addOns.length})</h2><button onClick={() => setForm('addon')} className="btn-primary">+ Añadir extra</button></div>
      <div className="mt-3 flex flex-wrap gap-2">
        {c.addOns.map((a) => <span key={a.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-4 pr-1 text-sm">{a.name} <span className="text-muted">+{money(a.price, cur)}</span><button onClick={() => delAddon(a)} aria-label={`Eliminar ${a.name}`} className="grid h-7 w-7 place-items-center rounded-full text-bad hover:bg-soft">✕</button></span>)}
        {!c.addOns.length && <p className="text-sm text-muted">Sin extras. Los extras se ofrecen al reservar.</p>}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Equipo ({c.staff.length})</h2><button onClick={() => setForm('staff')} className="btn-primary">+ Añadir profesional</button></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {c.staff.map((s) => (
          <div key={s.id} className="card flex items-center gap-3 !p-4"><Avatar name={s.initials || s.name} size="h-11 w-11" /><Link to={`/negocio/profesionales/${s.id}`} title={`Ver el historial de ${s.name}`} className="flex-1 text-left leading-tight hover:underline"><span className="block font-semibold">{s.name}</span><span className="text-sm text-muted">{s.role}</span></Link><button onClick={() => delStaff(s)} aria-label={`Eliminar a ${s.name}`} className="btn-ghost !px-3 !py-1.5 text-bad">Eliminar</button></div>
        ))}
      </div>

      {(form === 'svc' || form?.svc) && <ServiceForm cat={c} svc={form.svc} cur={cur} onClose={() => setForm(null)} onSaved={load} />}
      {delPro && <StaffDelete staff={delPro} onClose={() => setDelPro(null)} onDone={() => load()} />}
      {form === 'staff' && <SimpleForm title="Nuevo profesional" sub="Se añadirá a la agenda como una nueva columna." ok="Guardar profesional" fields={[['name', 'Nombre completo', 'Ej. Laura Méndez'], ['role', 'Especialidad', 'Ej. Estilista, esteticista'], ['email', 'Correo (opcional)', 'nombre@correo.com', 'email']]} validate={(v) => (!v.name?.trim() ? 'Escribe el nombre del profesional' : v.email?.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim()) ? 'El correo no es válido' : '')} onClose={() => setForm(null)} onSave={(v) => api.post('/biz/staff', v).then(() => { toast(`Profesional añadido: ${v.name}`); load(); })} />}
      {form === 'cat' && <SimpleForm title="Nueva categoría" sub="Agrupa tus servicios en la página y en la reserva." ok="Guardar categoría" fields={[['name', 'Nombre de la categoría', 'Ej. Depilación']]} validate={(v) => (!v.name?.trim() ? 'Escribe el nombre de la categoría' : c.categories.some((k) => k.name.toLowerCase() === v.name.trim().toLowerCase()) ? 'Esa categoría ya existe' : '')} onClose={() => setForm(null)} onSave={(v) => api.post('/biz/categories', v).then(() => { toast(`Categoría añadida: ${v.name}`); load(); })} />}
      {form === 'addon' && <SimpleForm title="Nuevo extra" sub="Se ofrece como complemento al reservar." ok="Guardar extra" validate={(v) => (!v.name?.trim() ? 'Escribe el nombre del extra' : v.price === undefined || v.price === '' || !(+v.price >= 0) ? 'Escribe un precio válido' : '')} fields={[['name', 'Nombre', 'Ej. Mascarilla nutritiva'], ['price', `Precio (${CURRENCIES[cur][0]})`, '0', 'number']]} onClose={() => setForm(null)} onSave={(v) => api.post('/biz/addons', { name: v.name, price: Math.round(toBase(+v.price || 0, cur) * 100) / 100 }).then(() => { toast('Extra añadido'); load(); })} />}
    </>
  );
}

function SimpleForm({ title, sub, fields, onClose, onSave, ok = 'Guardar', validate }) {
  const [v, setV] = useState({});
  const [err, setErr] = useState('');
  const save = async () => {
    setErr('');
    const m = validate?.(v);
    if (m) return setErr(m);
    try { await onSave(v); onClose(); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal onClose={onClose}>
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <p className="text-sm text-muted">{sub}</p>
      <div className="mt-4 space-y-3">
        {fields.map(([k, l, p, t]) => <Field key={k} label={l} id={`sf${k}`}><input id={`sf${k}`} autoFocus={k === fields[0][0]} onKeyDown={(e) => e.key === 'Enter' && save()} type={t || 'text'} className="field" placeholder={p} value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Field>)}
      </div>
      <p className="mt-3 min-h-5 text-sm text-bad" role="alert">{err}</p>
      <div className="mt-2 flex gap-2"><button onClick={onClose} className="flex-1 rounded-full border border-line py-2.5 font-medium transition hover:bg-soft">Cancelar</button><button onClick={save} className="flex-1 rounded-full bg-brand py-2.5 font-semibold text-white transition active:scale-95">{ok}</button></div>
    </Modal>
  );
}
