import { Link } from 'react-router-dom';
import { CalendarCheck, Lock, ShieldCheck, Wallet } from 'lucide-react';

const pillars = [
  {
    icon: CalendarCheck,
    title: 'Real availability checks',
    body: 'Confirmed rentals and owner-blocked ranges prevent double bookings across every category.'
  },
  {
    icon: Lock,
    title: 'Server-verified pricing',
    body: 'Subtotals, refundable security deposits, and platform fees are calculated strictly on the server.'
  },
  {
    icon: ShieldCheck,
    title: 'Moderated marketplace',
    body: 'Listings pass review before appearing publicly, and verified owners earn trust badges.'
  },
  {
    icon: Wallet,
    title: 'Monetize idle gear',
    body: 'Turn cameras, vehicles, power tools, musical instruments, and electronics into recurring income.'
  }
];

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <h1 className="text-4xl font-bold">About Rentora</h1>
      <p className="mt-4 max-w-2xl text-lg text-stone">
        Rentora is a peer-to-peer and multi-vendor rental marketplace built around a simple idea: access beats ownership when you only need something for a day, a week, or a project.
      </p>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {pillars.map((item) => (
          <div key={item.title} className="rounded-xl border border-line p-6">
            <item.icon className="h-6 w-6 text-cobalt" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold">{item.title}</h2>
            <p className="mt-2 text-sm text-stone">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl bg-mist p-8">
        <h2 className="text-2xl font-bold">Ready to rent or list?</h2>
        <p className="mt-2 text-sm text-stone">Explore hundreds of categories or turn on owner mode from your profile.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/browse" className="btn-primary">Browse rentals</Link>
          <Link to="/register" className="btn-secondary">Create an account</Link>
        </div>
      </div>
    </div>
  );
}
