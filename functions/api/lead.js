const jsonHeaders = {
  'Content-Type': 'application/json; charset=UTF-8',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: jsonHeaders,
  });
}

function cleanText(value, maxLength = 500) {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function cleanMultiline(value, maxLength = 4000) {
  return String(value || '')
    .replace(/\r\n|\r/g, '\n')
    .trim()
    .slice(0, maxLength);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeAnswers(data) {
  const answers = Array.isArray(data.respuestas) ? data.respuestas : [];

  return answers.map((answer, index) => {
    if (answer && typeof answer === 'object') {
      return {
        numero: cleanText(answer.numero || index + 1, 20),
        pregunta: cleanText(answer.pregunta, 500),
        ayuda: cleanText(answer.ayuda, 500),
        opcion: cleanText(answer.opcion, 20),
        respuesta: cleanText(answer.respuesta, 500),
        puntaje: typeof answer.puntaje === 'number' ? answer.puntaje : null,
      };
    }

    return {
      numero: String(index + 1),
      pregunta: `Pregunta ${index + 1}`,
      ayuda: '',
      opcion: '',
      respuesta: cleanMultiline(answer),
      puntaje: null,
    };
  });
}

function levelLabel(level) {
  const labels = {
    ok: 'Bajo riesgo',
    warn: 'Riesgo alto',
    crit: 'Riesgo critico',
  };

  return labels[level] || cleanText(level, 80) || 'Sin clasificar';
}

function formatLeadEmailText(data) {
  const answers = normalizeAnswers(data);
  const answersText = answers.length
    ? answers.map((answer) => {
        const option = answer.opcion ? ` (${answer.opcion})` : '';
        const help = answer.ayuda ? `\nContexto: ${answer.ayuda}` : '';
        return `${answer.numero}. ${answer.pregunta}${help}\nRespuesta${option}: ${answer.respuesta}`;
      }).join('\n\n')
    : 'No se recibieron respuestas detalladas.';

  return `Nuevo formulario recibido desde Smart JRC.

Datos de contacto
Nombre: ${cleanText(data.nombre, 120)}
Email: ${cleanText(data.email, 180)}
Telefono: ${cleanText(data.telefono, 80)}
Ciudad / Pais: ${cleanText(data.ciudad, 120)}
Profesion: ${cleanText(data.profesion, 160)}
Quiere consulta: ${data.cita ? 'Si' : 'No'}

Resultado del diagnostico
Nicho: ${cleanText(data.nicho, 160)}
Nivel: ${levelLabel(data.nivel)}
Proteccion: ${cleanText(data.proteccion, 40)}

Metadata
Fuente: ${cleanText(data.fuente || 'Landing diagnostico', 160)}
Fecha: ${cleanText(data.timestamp || new Date().toISOString(), 80)}

Respuestas
${answersText}`;
}

function infoRow(label, value) {
  return `
    <tr>
      <td style="padding:10px 0;color:#6B7280;font-size:13px;">${escapeHtml(label)}</td>
      <td style="padding:10px 0;color:#14213D;font-size:14px;font-weight:700;text-align:right;">${escapeHtml(value || 'No indicado')}</td>
    </tr>
  `;
}

function formatLeadEmailHtml(data) {
  const answers = normalizeAnswers(data);
  const safeLevel = levelLabel(data.nivel);
  const answersHtml = answers.length
    ? answers.map((answer) => {
        const option = answer.opcion ? `<span style="color:#2E7A6A;font-weight:800;">${escapeHtml(answer.opcion)}</span> · ` : '';
        const help = answer.ayuda
          ? `<p style="margin:8px 0 0;color:#6B7280;font-size:13px;line-height:1.45;">${escapeHtml(answer.ayuda)}</p>`
          : '';

        return `
          <div style="border:1px solid #E5E7EB;border-radius:8px;padding:18px 18px 16px;margin:0 0 14px;background:#FFFFFF;">
            <div style="color:#2E7A6A;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px;">Pregunta ${escapeHtml(answer.numero)}</div>
            <h3 style="margin:0;color:#14213D;font-size:16px;line-height:1.35;">${escapeHtml(answer.pregunta)}</h3>
            ${help}
            <div style="margin-top:14px;padding:12px 14px;border-radius:8px;background:#F4F7F6;color:#14213D;font-size:15px;line-height:1.45;">
              ${option}${escapeHtml(answer.respuesta || 'Sin respuesta')}
            </div>
          </div>
        `;
      }).join('')
    : '<p style="margin:0;color:#6B7280;">No se recibieron respuestas detalladas.</p>';

  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#F4F7F6;font-family:Arial,Helvetica,sans-serif;color:#14213D;">
    <div style="display:none;max-height:0;overflow:hidden;">Nuevo lead del diagnostico patrimonial Smart JRC.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4F7F6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;background:#FFFFFF;border-radius:8px;overflow:hidden;border:1px solid #E5E7EB;">
            <tr>
              <td style="background:#14213D;padding:28px 30px;color:#FFFFFF;">
                <div style="font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#75C9B7;">Smart JRC</div>
                <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;">Nuevo lead del diagnostico patrimonial</h1>
                <p style="margin:10px 0 0;color:#DCE1EE;font-size:15px;line-height:1.5;">Formulario recibido desde ${escapeHtml(cleanText(data.fuente || 'Landing diagnostico', 160))}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 30px 8px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="width:33.33%;padding:0 8px 14px 0;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Nicho</div>
                        <div style="margin-top:8px;color:#14213D;font-size:16px;font-weight:800;">${escapeHtml(cleanText(data.nicho, 160))}</div>
                      </div>
                    </td>
                    <td style="width:33.33%;padding:0 8px 14px;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Nivel</div>
                        <div style="margin-top:8px;color:#C5892B;font-size:16px;font-weight:800;">${escapeHtml(safeLevel)}</div>
                      </div>
                    </td>
                    <td style="width:33.33%;padding:0 0 14px 8px;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Proteccion</div>
                        <div style="margin-top:8px;color:#2E7A6A;font-size:16px;font-weight:800;">${escapeHtml(cleanText(data.proteccion, 40))}</div>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 30px 24px;">
                <h2 style="margin:0 0 12px;color:#14213D;font-size:18px;">Datos de contacto</h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #E5E7EB;border-bottom:1px solid #E5E7EB;">
                  ${infoRow('Nombre', cleanText(data.nombre, 120))}
                  ${infoRow('Email', cleanText(data.email, 180))}
                  ${infoRow('Telefono', cleanText(data.telefono, 80))}
                  ${infoRow('Ciudad / Pais', cleanText(data.ciudad, 120))}
                  ${infoRow('Profesion', cleanText(data.profesion, 160))}
                  ${infoRow('Quiere consulta', data.cita ? 'Si' : 'No')}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 30px 28px;">
                <h2 style="margin:0 0 14px;color:#14213D;font-size:18px;">Respuestas completas</h2>
                ${answersHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 30px;background:#F4F7F6;color:#6B7280;font-size:12px;line-height:1.5;">
                Fecha: ${escapeHtml(cleanText(data.timestamp || new Date().toISOString(), 80))}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendToWebhook(env, data) {
  if (!env.LEAD_WEBHOOK_URL) return null;

  const response = await fetch(env.LEAD_WEBHOOK_URL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Webhook failed with status ${response.status}`);
  }

  return {provider: 'webhook'};
}

async function sendWithResend(env, data) {
  if (!env.RESEND_API_KEY) return null;

  const toEmail = env.LEAD_TO_EMAIL || 'jrcampos.s@gmail.com';
  const fromEmail = env.LEAD_FROM_EMAIL || 'Smart JRC <no-reply@jrcsmartfinancial.com>';
  const subject = 'Nuevo lead del diagnostico patrimonial';
  const text = formatLeadEmailText(data);
  const html = formatLeadEmailHtml(data);

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: data.email,
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend failed with status ${response.status}: ${detail}`);
  }

  return {provider: 'resend'};
}

async function handlePost({request, env}) {
  let data;

  try {
    data = await request.json();
  } catch (error) {
    return jsonResponse({ok: false, message: 'Invalid JSON payload'}, 400);
  }

  const name = cleanText(data.nombre, 120);
  const email = cleanText(data.email, 180);
  const phone = cleanText(data.telefono, 80);

  if (!name || !isEmail(email) || !phone) {
    return jsonResponse({ok: false, message: 'Missing required fields'}, 422);
  }

  const payload = {
    ...data,
    nombre: name,
    email,
    telefono: phone,
    ciudad: cleanText(data.ciudad, 120),
    profesion: cleanText(data.profesion, 160),
    fuente: cleanText(data.fuente || 'Landing diagnostico', 160),
    timestamp: cleanText(data.timestamp || new Date().toISOString(), 80),
  };

  try {
    const result = await sendToWebhook(env, payload) || await sendWithResend(env, payload);

    if (!result) {
      return jsonResponse({
        ok: false,
        message: 'Lead provider is not configured',
      }, 500);
    }

    return jsonResponse({ok: true, provider: result.provider});
  } catch (error) {
    console.error(error);
    return jsonResponse({ok: false, message: 'Lead could not be sent'}, 500);
  }
}

export async function onRequest(context) {
  if (context.request.method !== 'POST') {
    return jsonResponse({ok: false, message: 'Method not allowed'}, 405);
  }

  return handlePost(context);
}
