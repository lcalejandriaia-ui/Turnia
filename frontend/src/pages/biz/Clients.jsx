import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api, qs } from '../../lib/api.js';
import { Avatar, Empty, Filters, Modal, Spinner, Table, Tabs, usePaged } from '../../components/ui.jsx';

export function ClientFields({ v, set }) {
  return (
    <div className="space-y-2">
      <input className="field" placeholder="Nombre completo" aria-label="Nombre completo" value={v.name || ''} onChange={(e) => set({ ...v, name: e.target.value })} />
      <div className="grid grid-cols-2 gap-2">
        <input className="field" inputMode="numeric" placeholder="Cédula" aria-label="Cédula" value={v.docId || ''} onChange={(e) => set({ ...v, docId: e.target.value.replace(/\D/g, '') })} />
        <input className="field" type="tel" placeholder="Celular" aria-label="Celular" value={v.phone || ''} onChange={(e) => set({ ...v, phone: e.target.value.replace(/\D/g, '') })} />
      </div>
      <input className="field" type="email" placeholder="Correo electrónico" aria-label="Correo electrónico" value={v.email || ''} onChange={(e) => set({ ...v, email: e.target.value })} />
    </div>
  );
}

export default function Clients() {
  const { toast, confirm, offerUndo } = useApp();
  const nav = useNavigate();
  const [tab, setTab] = useState('act');
  const [view, setView] = useState('grid');
  const [F, setF] = useState({ q: '', account: '' });
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api.get('/biz/clients' + qs({ deleted: tab === 'del' ? '1' : '', q: F.q, account: F.account })).then(setD).catch((e) => toast(e.message));
  useEffect(() => { load(); }, [tab, F.q, F.account]); // eslint-disable-line
  const { slice, pager } = usePaged(d?.clients || []);

  const del = async (c) => {
    const n = c.upcoming || 0;
    if (!(await confirm('Eliminar cliente', `${c.name} pasará a Clientes eliminados y podrás seguir viendo su historial${n ? `. Tiene ${n} cita(s) próxima(s) que se mantendrán en la agenda` : ''}.`))) return;
    await api.del(`/biz/clients/${c.id}`);
    load();
    offerUndo(`Cliente movido a Eliminados: ${c.name}`, async () => { await api.post(`/biz/clients/${c.id}/restore`); load(); });
  };
  const restore = async (c) => {
    if (!(await confirm('Restaurar cliente', `${c.name} volverá a la lista de clientes activos.`, { ok: 'Sí, restaurar', neutral: true }))) return;
    await api.post(`/biz/clients/${c.id}/restore`);
    toast('Cliente restaurado');
    load();
  };
  const save = async () => {
    setErr('');
    try { const c = await api.post('/biz/clients', form); toast(`Cliente añadido: ${c.name}`); setForm(null); load(); } catch (e) { setErr(e.message); }
  };

  const badge = (c) => <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${c.hasAccount ? 'bg-ok/10 text-ok' : 'bg-soft text-muted'}`}>{c.hasAccount ? 'Con cuenta' : 'Sin cuenta'}</span>;
  const acts = (c) => (
    <span className="flex gap-3">
      <Link to={`/negocio/clientes/${c.id}`} className="font-medium text-bt hover:underline">Ver historial</Link>
      {tab === 'act' ? <button onClick={() => del(c)} className="font-medium text-bad hover:underline">Eliminar</button> : <button onClick={() => restore(c)} className="font-medium text-bt hover:underline">Restaurar</button>}
    </span>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold tracking-tight">Clientes</h1>{d && <p className="text-sm text-muted">{d.counts.active} activos, {d.counts.deleted} eliminados</p>}</div>
        <button onClick={() => { setForm({}); setErr(''); }} className="btn-primary">+ Añadir cliente</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} items={[['act', `Clientes${d ? ` (${d.counts.active})` : ''}`], ['del', `Eliminados${d ? ` (${d.counts.deleted})` : ''}`]]} />
        <Tabs value={view} onChange={setView} items={[['grid', 'Mosaico'], ['list', 'Lista']]} />
      </div>
      <div className="mt-4">
        <Filters count={(F.q ? 1 : 0) + (F.account ? 1 : 0)} onClear={() => setF({ q: '', account: '' })}>
          <div className="sm:col-span-2"><label className="label" htmlFor="cq">Buscar</label><input id="cq" className="field" placeholder="Nombre, cédula, correo o celular" value={F.q} onChange={(e) => setF({ ...F, q: e.target.value })} /></div>
          <div><label className="label" htmlFor="ca">Cuenta</label><select id="ca" className="field" value={F.account} onChange={(e) => setF({ ...F, account: e.target.value })}><option value="">Todos</option><option value="1">Con cuenta</option><option value="0">Sin cuenta</option></select></div>
        </Filters>
        {!d ? <Spinner /> : d.clients.length ? (
          <>
            {view === 'list' ? (
              <Table min="min-w-[900px]" head={['Cliente', 'Cédula', 'Correo', 'Celular', 'Cuenta', 'Citas', '']} rows={slice.map((c) => [
                <button key="n" onClick={() => nav(`/negocio/clientes/${c.id}`)} className="flex items-center gap-2 text-left font-medium hover:underline"><Avatar name={c.name} url={c.photoUrl} />{c.name}</button>,
                c.docId || '-', c.email || '-', c.phone || '-', badge(c), c.appointments, acts(c),
              ])} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {slice.map((c) => (
                  <article key={c.id} className="card">
                    <button onClick={() => nav(`/negocio/clientes/${c.id}`)} className="flex w-full items-center gap-3 text-left"><Avatar name={c.name} url={c.photoUrl} size="h-14 w-14" /><span className="min-w-0 leading-tight"><span className="block truncate font-semibold">{c.name}</span><span className="block truncate text-sm text-muted">{c.email || c.phone || 'Sin contacto'}</span></span></button>
                    <div className="mt-3 flex items-center justify-between text-sm">{badge(c)}<span className="text-muted">{c.appointments} citas</span></div>
                    <div className="mt-3 border-t border-line pt-3 text-sm">{acts(c)}</div>
                  </article>
                ))}
              </div>
            )}
            {pager}
          </>
        ) : <Empty>{tab === 'act' ? 'No hay clientes con esos filtros.' : 'No hay clientes eliminados.'}</Empty>}
      </div>
      {form && (
        <Modal onClose={() => setForm(null)}>
          <h2 className="text-xl font-bold tracking-tight">Nuevo cliente</h2>
          <p className="mb-4 text-sm text-muted">Se guardará en tu lista de clientes.</p>
          <ClientFields v={form} set={setForm} />
          <p className="mt-2 min-h-5 text-sm text-bad" role="alert">{err}</p>
          <div className="mt-2 flex gap-2"><button onClick={() => setForm(null)} className="btn-ghost flex-1">Cancelar</button><button onClick={save} className="btn-primary flex-1">Guardar cliente</button></div>
        </Modal>
      )}
    </>
  );
}
