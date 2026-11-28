import { DocPage } from '@/components/DocPage';

export default function Guidelines() {
  return (
    <DocPage kicker="Community guidelines" title="Travel friends, not dating." intro="Sanchari works because people show up, respect the group and look out for each other."
      sections={[
        { h: 'Be real', p: [['Use your real first name and a recent photo of yourself.', 'Be honest about your age, plans and what you’ve paid or been paid.']] },
        { h: 'Be respectful', p: [['No flirting pressure, unwanted advances or sexual messages. This is not a dating app.', 'No hate, harassment or bullying, online or on the trip.', 'Respect the group’s pace, the host’s plan and the places you visit.']] },
        { h: 'Be safe', p: [['Meet at the public meeting point shown on the trip.', 'Tell someone you trust where you’re going.', 'Don’t pressure anyone into alcohol, risky activities or sharing rooms.', 'In an emergency, call 112.']] },
        { h: 'Hosts', p: [['Post accurate dates, prices, inclusions and refund rules.', 'Refund people under your stated rules.', 'Cancelling two trips in a row removes hosting rights.']] },
        { h: 'Report and block', p: ['If something feels off, report it from the person’s profile or the trip page. Reports are private: the person is not told who reported them. Blocking stops all contact immediately.'] },
      ]} />
  );
}
