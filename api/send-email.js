export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { to, type, data } = req.body
  if (!type) return res.status(400).json({ error: 'Missing required fields' })
  const RESEND_KEY = process.env.RESEND_API_KEY
  const FROM_EMAIL = process.env.FROM_EMAIL || 'Marey Garantia <onboarding@resend.dev>'
  const ADMIN_EMAIL = process.env.ADMIN_NOTIFY_EMAIL || 'mvelez@marey.com'
  const LOGO = process.env.LOGO_URL || ''
  let subject, html, recipient = to

  if (type === 'submitted') {
    if (!to) return res.status(400).json({ error: 'Missing to' })
    subject = 'Marey - Tu solicitud de garant\u00eda fue recibida'
    html = '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#fafaf8;">'
      + '<div style="background:#fff;padding:24px 32px;text-align:center;border-bottom:1px solid #eee;">'
      + '<img src="' + LOGO + '" alt="Marey" style="height:32px;">'
      + '</div>'
      + '<div style="padding:32px;">'
      + '<h2 style="color:#1a1a1a;font-size:20px;margin:0 0 16px;">Solicitud recibida</h2>'
      + '<p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 24px;">Hola <strong>' + data.customer_name + '</strong>, hemos recibido tu solicitud de garant\u00eda para tu calentador Marey. Tu solicitud est\u00e1 siendo revisada.</p>'
      + '<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:20px;margin-bottom:24px;">'
      + '<table style="width:100%;font-size:14px;border-collapse:collapse;">'
      + '<tr><td style="padding:8px 0;color:#999;">Modelo</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.model_name + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">N\u00famero de serie</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.serial_number + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Tienda</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.store_name || '\u2014') + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Status</td><td style="padding:8px 0;text-align:right;"><span style="background:#fff8e1;color:#8d6e00;padding:4px 12px;border-radius:12px;font-size:12px;font-weight:600;">Pendiente</span></td></tr>'
      + '</table></div>'
      + '<div style="background:#fff8e1;border-radius:10px;padding:14px 16px;margin-bottom:24px;">'
      + '<p style="color:#6d5300;font-size:13px;margin:0;line-height:1.6;">Tu garant\u00eda est\u00e1 pendiente de aprobaci\u00f3n. Te notificaremos por email cuando sea aprobada.</p>'
      + '</div>'
      + (data.receipt_url ? '<p style="color:#555;font-size:12px;line-height:1.6;margin:0 0 16px;">Tu recibo de compra est\u00e1 adjunto a este email. Conserva este correo como respaldo de tu evidencia de compra.</p>' : '')
      + '<p style="color:#999;font-size:12px;line-height:1.6;margin:0;">Puedes verificar el status de tu garant\u00eda en cualquier momento con tu n\u00famero de serie.</p>'
      + '</div>'
      + '<div style="text-align:center;padding:16px;border-top:1px solid #eee;">'
      + '<p style="color:#ccc;font-size:10px;margin:0;letter-spacing:1px;">MAREY \u00B7 DESDE 1955</p>'
      + '</div></div>'
  } else if (type === 'approved') {
    if (!to) return res.status(400).json({ error: 'Missing to' })
    subject = 'Marey - Tu garant\u00eda fue aprobada'
    html = '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#fafaf8;">'
      + '<div style="background:#fff;padding:24px 32px;text-align:center;border-bottom:1px solid #eee;">'
      + '<img src="' + LOGO + '" alt="Marey" style="height:32px;">'
      + '</div>'
      + '<div style="padding:32px;">'
      + '<h2 style="color:#1a1a1a;font-size:20px;margin:0 0 16px;">Garant\u00eda aprobada</h2>'
      + '<p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 24px;">Hola <strong>' + data.customer_name + '</strong>, tu garant\u00eda ha sido aprobada exitosamente. Tu calentador Marey est\u00e1 cubierto por los pr\u00f3ximos <strong>' + (data.warranty_years || 5) + ' a\u00f1os</strong>.</p>'
      + '<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:20px;margin-bottom:24px;">'
      + '<table style="width:100%;font-size:14px;border-collapse:collapse;">'
      + '<tr><td style="padding:8px 0;color:#999;">Modelo</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.model_name + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">N\u00famero de serie</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.serial_number + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Tienda</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.store_name || '\u2014') + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Garant\u00eda</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.warranty_years || 5) + ' a\u00f1os</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Expira</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.warranty_expiration + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Status</td><td style="padding:8px 0;text-align:right;"><span style="background:#e8f5e9;color:#1a6b3f;padding:4px 12px;border-radius:12px;font-size:12px;font-weight:600;">Aprobada</span></td></tr>'
      + '</table></div>'
      + '<div style="background:#e8f5e9;border-radius:10px;padding:14px 16px;margin-bottom:24px;">'
      + '<p style="color:#1a5c30;font-size:13px;margin:0;line-height:1.6;">Tu garant\u00eda est\u00e1 activa y vigente. Conserva tu recibo de compra como respaldo.</p>'
      + '</div>'
      + (data.receipt_url ? '<p style="color:#555;font-size:12px;line-height:1.6;margin:0 0 16px;">Tu recibo de compra est\u00e1 adjunto a este email. Guarda este correo como respaldo de tu garant\u00eda.</p>' : '')
      + '<p style="color:#999;font-size:12px;line-height:1.6;margin:0;">Puedes verificar el status de tu garant\u00eda en cualquier momento con tu n\u00famero de serie.</p>'
      + '</div>'
      + '<div style="text-align:center;padding:16px;border-top:1px solid #eee;">'
      + '<p style="color:#ccc;font-size:10px;margin:0;letter-spacing:1px;">MAREY \u00B7 DESDE 1955</p>'
      + '</div></div>'
  } else if (type === 'admin_notify') {
    recipient = ADMIN_EMAIL
    subject = 'Nueva solicitud de garant\u00eda - ' + data.model_name + ' (' + data.serial_number + ')'
    html = '<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;background:#fafaf8;">'
      + '<div style="background:#fff;padding:24px 32px;text-align:center;border-bottom:1px solid #eee;">'
      + '<img src="' + LOGO + '" alt="Marey" style="height:32px;">'
      + '</div>'
      + '<div style="padding:32px;">'
      + '<h2 style="color:#1a1a1a;font-size:20px;margin:0 0 16px;">Nueva solicitud de garant\u00eda</h2>'
      + '<p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 24px;">Se ha recibido una nueva solicitud de garant\u00eda pendiente de revisi\u00f3n.</p>'
      + '<div style="background:#fff;border:1px solid #eee;border-radius:12px;padding:20px;margin-bottom:24px;">'
      + '<table style="width:100%;font-size:14px;border-collapse:collapse;">'
      + '<tr><td style="padding:8px 0;color:#999;">Cliente</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.customer_name + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Email</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.customer_email + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Tel\u00e9fono</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.customer_phone || '\u2014') + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Pueblo</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.pueblo_name || '\u2014') + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Modelo</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.model_name + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">N\u00famero de serie</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + data.serial_number + '</td></tr>'
      + '<tr><td style="padding:8px 0;color:#999;">Tienda</td><td style="padding:8px 0;text-align:right;font-weight:600;color:#1a1a1a;">' + (data.store_name || '\u2014') + '</td></tr>'
      + '</table></div>'
      + '<div style="background:#e8f0fe;border-radius:10px;padding:14px 16px;">'
      + '<p style="color:#0047AB;font-size:13px;margin:0;line-height:1.6;">Entra al panel administrativo para revisar y aprobar esta solicitud.</p>'
      + '</div>'
      + '</div>'
      + '<div style="text-align:center;padding:16px;border-top:1px solid #eee;">'
      + '<p style="color:#ccc;font-size:10px;margin:0;letter-spacing:1px;">MAREY \u00B7 DESDE 1955</p>'
      + '</div></div>'
  } else {
    return res.status(400).json({ error: 'Invalid email type' })
  }

  try {
    const emailPayload = { from: FROM_EMAIL, to: recipient, subject, html }

    // Attach receipt if available
    if (data.receipt_url) {
      try {
        const imgResponse = await fetch(data.receipt_url)
        if (imgResponse.ok) {
          const buffer = await imgResponse.arrayBuffer()
          const base64 = Buffer.from(buffer).toString('base64')
          const contentType = imgResponse.headers.get('content-type') || 'image/jpeg'
          const ext = contentType.includes('png') ? 'png' : 'jpg'
          emailPayload.attachments = [{
            filename: 'recibo_' + data.serial_number + '.' + ext,
            content: base64
          }]
        }
      } catch (e) { console.log('Could not attach receipt:', e.message) }
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + RESEND_KEY },
      body: JSON.stringify(emailPayload)
    })
    const result = await response.json()
    if (!response.ok) return res.status(400).json({ error: result })
    return res.status(200).json({ success: true, id: result.id })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}
