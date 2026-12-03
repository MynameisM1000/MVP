function clean(value, max = 300) {
  return String(value || '').trim().replace(/[<>]/g, '').slice(0, max);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({ error: 'Telegram ещё не настроен на сервере.' });
  }

  const body = req.body || {};
  // Honeypot: bots often fill hidden fields. Return success without forwarding.
  if (body.website) return res.status(200).json({ ok: true });

  const name = clean(body.name, 80);
  const contact = clean(body.contact, 100);
  const meal = clean(body.meal, 120);
  const time = clean(body.time, 80);

  if (name.length < 2 || contact.length < 5 || !meal || !time) {
    return res.status(400).json({ error: 'Проверьте имя, контакт и выбранное блюдо.' });
  }

  const text = [
    '🥗 <b>Новая заявка — Healthy Station</b>',
    '',
    `<b>Имя:</b> ${escapeHtml(name)}`,
    `<b>Контакт:</b> ${escapeHtml(contact)}`,
    `<b>Блюдо:</b> ${escapeHtml(meal)}`,
    `<b>Время получения:</b> ${escapeHtml(time)}`,
    '',
    `<i>Получено: ${new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Almaty' })} (Алматы)</i>`
  ].join('\n');

  try {
    const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' })
    });
    const result = await tg.json();
    if (!tg.ok || !result.ok) {
      console.error('Telegram API error:', result);
      return res.status(502).json({ error: 'Telegram не принял заявку. Попробуйте позже.' });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Telegram request failed:', error);
    return res.status(502).json({ error: 'Не удалось связаться с Telegram.' });
  }
};

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
