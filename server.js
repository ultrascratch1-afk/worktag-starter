// server.js — WorkTag starter
// Render environment variables needed:
// TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NUMBER, FORWARD_TO, INTAKE_LINK

const express = require('express');
const twilio = require('twilio');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NUMBER, FORWARD_TO } = process.env;
const INTAKE_LINK = process.env.INTAKE_LINK || 'https://example.com/intake';
const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

// 1) Incoming call -> ring owner's cell for 15s. If unanswered, we get /call-result.
app.post('/call', (req, res) => {
  const twiml = new twilio.twiml.VoiceResponse();
  const dial = twiml.dial({ timeout: 15, action: '/call-result' });
  dial.number(FORWARD_TO);
  res.type('text/xml').send(twiml.toString());
});

// 2) Twilio tells us how the call ended. If not answered -> text the caller back.
app.post('/call-result', async (req, res) => {
  const status = req.body.DialCallStatus; // completed | no-answer | busy | failed
  const from = req.body.From;
  console.log(`[call-result] ${from} -> ${status}`);
  if (status !== 'completed' && from) {
    try {
      await client.messages.create({
        to: from,
        from: TWILIO_NUMBER,
        body: `Sorry we missed you! Send us your details here and we'll get right back to you: ${INTAKE_LINK}`,
      });
      console.log('[textback] sent');
    } catch (e) {
      console.error('[textback] error', e.message);
    }
  }
  res.sendStatus(200);
});

// 3) Inbound SMS -> log + auto-reply. Later this becomes a workflow run.
app.post('/sms', (req, res) => {
  console.log(`[sms] ${req.body.From}: ${req.body.Body}`);
  const twiml = new twilio.twiml.MessagingResponse();
  twiml.message("Got it — we'll follow up shortly.");
  res.type('text/xml').send(twiml.toString());
});

app.get('/', (_req, res) => res.send('WorkTag starter is running.'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));