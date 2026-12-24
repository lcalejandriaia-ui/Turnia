// Calificaciones: ficha rápida del cliente (cliModal del prototipo)
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { Avatar, Modal, Spinner } from '../ui.jsx';

export default function ClientModal({ clientId, name, onClose }) {
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => { api.get(`/biz/clients/${clientId}`).then(setD).catch(() => setErr(true)); }, [clientId]);

  if (err) {
    return (
      <Modal onClose={onClose}>
        <h2 className="text-xl font-bold tracking-tight">Datos del cliente</h2>
        <p className="mt-2 text-sm text-muted">{name || 'Cliente'} aún no tiene datos completos en tu lista de clientes.</p>
        <div className="mt-6"><button onClick={onClose} className="btn-ghost w-full">Entendido</button></div>
      </Modal>
    );
  }
  if (!d) return <Modal onClose={onClose}><Spinner /></Modal>;
  const c = d.client;
  const rows = [['Cédula', c.docId || '-'], ['Correo', c.email || '-'], ['Celular', c.phone || '-'], ['Citas', d.stats.appointments], ['Calificaciones dadas', d.stats.reviews]];
  return (
    <Modal onClose={onClose}>
      <div className="flex items-center gap-4">
        <Avatar name={c.name} url={c.photoUrl} size="h-16 w-16" />
        <div><h2 className="text-xl font-bold tracking-tight">{c.name}</h2><p className="text-sm text-muted">{c.hasAccount ? 'Con cuenta en Turnia' : 'Sin cuenta'}{c.deleted ? ', eliminado' : ''}</p></div>
      </div>
      <dl className="mt-5 space-y-2 text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="break-all text-right">{v}</dd></div>)}
      </dl>
      <div className="mt-6 flex gap-2">
        <button onClick={onClose} className="btn-ghost flex-1">Cerrar</button>
        <button onClick={() => { onClose(); nav(`/negocio/clientes/${c.id}`); }} className="btn-primary flex-1">Ver historial</button>
      </div>
    </Modal>
  );
}
