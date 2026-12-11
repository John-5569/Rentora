import { useState } from 'react';
import { Mail, MapPin, ShieldAlert } from 'lucide-react';
import Alert from '../components/Alert.jsx';
import FormField from '../components/FormField.jsx';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 lg:grid-cols-[1fr_1.2fr]">
      <div>
        <h1 className="text-4xl font-bold">Contact & support</h1>
        <p className="mt-3 text-stone">
          Questions about a booking, security deposit, or listing moderation? Reach out to our marketplace operations team.
        </p>
        <div className="mt-8 space-y-4 text-sm">
          <p className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-cobalt" aria-hidden="true" />
            support@rentora.local
          </p>
          <p className="flex items-center gap-3">
            <MapPin className="h-5 w-5 text-cobalt" aria-hidden="true" />
            Bengaluru & Hyderabad Operations Hub
          </p>
          <p className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-cobalt" aria-hidden="true" />
            For active booking disputes, open a dispute directly from your booking detail page for fastest resolution.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-line p-6">
        <Alert type="success">
          {submitted ? 'Message received. Our support team will follow up via email.' : ''}
        </Alert>
        <FormField label="Your name" htmlFor="contact-name">
          <input id="contact-name" required className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="Email address" htmlFor="contact-email">
          <input id="contact-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <FormField label="Subject" htmlFor="contact-subject">
          <input id="contact-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </FormField>
        <FormField label="Message" htmlFor="contact-message">
          <textarea id="contact-message" rows="4" required className="input" value={message} onChange={(e) => setMessage(e.target.value)} />
        </FormField>
        <button type="submit" className="btn-primary">Send message</button>
      </form>
    </div>
  );
}
