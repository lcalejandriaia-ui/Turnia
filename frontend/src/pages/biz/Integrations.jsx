import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { api } from '../../lib/api.js';
import { Spinner } from '../../components/ui.jsx';
import { APII, BIc, BOLTI, CALI, IntBadge, MLI, SMI, WAI } from '../../components/biz-cfg/int-common.jsx';
import { WaView } from '../../components/biz-cfg/int-wa.jsx';
import { ApiView } from '../../components/biz-cfg/int-api.jsx';

const COMPARE = [
  ['Cómo se conecta', 'Escaneas un código QR como en WhatsApp Web', 'Cuenta de WhatsApp Business Platform (Meta) y un token'],
  ['Tiempo', 'Unos 3 minutos', 'De horas a varios días, según la verificación del negocio'],
  ['Número', 'Tu número actual', 'Un número dedicado, o Coexistencia con la app WhatsApp Business'],
  ['Mensajes', 'Envío rápido, sin plantillas de Meta', 'Plantillas aprobadas por Meta para iniciar conversaciones'],
  ['Costo', 'Sin cobro por mensaje de Meta', 'Meta cobra por mensaje según la categoría'],
  ['A tener en cuenta', 'No es la vía oficial: los envíos masivos pueden hacer que WhatsApp limite el número', 'Requiere más configuración, pero es la vía oficial'],
  ['Ideal para', 'Pocos envíos al día', 'Muchos envíos o varias personas atendiendo'],
];

export default function Integrations() {
  const { toast, confirm } = useApp();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const v = sp.get('vista') || '';
  const [I, setI] = useState(null);

  useEffect(() => { api.get('/biz/integrations').then(setI).catch((e) => toast(e.message)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (x) => { setSp(x ? { vista: x } : {}); window.scrollTo(0, 0); };
  // "Personalizar en Mensajes": Mensajes muestra arriba "← Integraciones" o "← WhatsApp"
  const toMessages = (canal, desde = 'integraciones') => { nav(`/negocio/mensajes?desde=${desde}&canal=${canal}`); window.scrollTo(0, 0); };

  if (!I) return <Spinner />;
  if (v === 'wa') return <WaView I={I} setI={setI} toast={toast} confirm={confirm} onBack={() => open('')} onMessages={() => toMessages('wa', 'whatsapp')} />;
  if (v === 'api') return <ApiView I={I} setI={setI} toast={toast} confirm={confirm} onBack={() => open('')} />;

  const soon = <span className="whitespace-nowrap rounded-full bg-soft px-2.5 py-1 text-xs font-medium text-muted">Próximamente</span>;
  const card = (ic, c, t, d, badge, btn) => (
    <article key={t} className="card flex flex-col">
      <div className="flex items-start justify-between gap-3"><BIc c={c}>{ic}</BIc>{badge}</div>
      <h2 className="mt-4 font-semibold">{t}</h2>
      <p className="mt-1 flex-1 text-sm text-muted">{d}</p>
      <div className="mt-4">{btn}</div>
    </article>
  );

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Integraciones</h1>
      <p className="mt-1 text-sm text-muted">Conecta tus canales para enviar recordatorios automáticos desde tu propio número.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {card(WAI, '#1FA855', 'WhatsApp con tu número', 'Vincula tu WhatsApp escaneando un código QR o con tu número de teléfono. Los recordatorios salen desde tu número.', <IntBadge on={I.wa.st === 'on'} />, <button onClick={() => open('wa')} className="btn-primary">{I.wa.st === 'on' ? 'Gestionar' : 'Vincular mi WhatsApp'}</button>)}
        {card(APII, '#4233CE', 'WhatsApp por API', 'Conecta la API oficial de WhatsApp Business (Meta) o un proveedor compatible. Recomendado para volúmenes altos.', <IntBadge on={I.api.st === 'on'} />, <button onClick={() => open('api')} className="btn-primary">{I.api.st === 'on' ? 'Gestionar' : 'Configurar API'}</button>)}
        {card(MLI, '#E8742C', 'Correo electrónico', 'Incluido. Personaliza el diseño, los colores y el logo de tus correos.', <IntBadge on={I.channels.email} />, <button onClick={() => toMessages('email')} className="btn-ghost">Personalizar en Mensajes</button>)}
        {card(SMI, '#0A86A0', 'SMS', 'Incluido. Mensajes cortos como segundo aviso para quienes no usan WhatsApp.', <IntBadge on={I.channels.sms} />, <button onClick={() => toMessages('sms')} className="btn-ghost">Personalizar en Mensajes</button>)}
        {card(CALI, '#6D5BF5', 'Google Calendar', 'Sincroniza tu agenda con Google Calendar.', soon, <button disabled className="btn-ghost opacity-50">Pronto</button>)}
        {card(BOLTI, '#2FA55B', 'Webhooks y Zapier', 'Envía eventos de tus citas a otras aplicaciones.', soon, <button disabled className="btn-ghost opacity-50">Pronto</button>)}
      </div>
      <h2 className="mt-10 text-lg font-bold">¿Código QR o API oficial?</h2>
      <p className="text-sm text-muted">Las dos opciones envían desde tu número. Esta es la diferencia.</p>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-muted"><tr><th scope="col" className="p-4 font-medium"><span className="sr-only">Aspecto</span></th><th scope="col" className="p-4 font-medium">Escanear código QR</th><th scope="col" className="p-4 font-medium">API oficial de WhatsApp Business</th></tr></thead>
          <tbody>
            {COMPARE.map((r) => (
              <tr key={r[0]} className="border-t border-line transition hover:bg-soft"><th scope="row" className="p-4 font-bold">{r[0]}</th><td className="p-4">{r[1]}</td><td className="p-4">{r[2]}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
