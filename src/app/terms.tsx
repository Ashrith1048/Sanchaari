import { DocPage } from '@/components/DocPage';

export default function Terms() {
  return (
    <DocPage kicker="Terms of use" title="The deal, in plain words." intro="By using Sanchari you agree to these terms. They are short on purpose."
      sections={[
        { h: 'What Sanchari is', p: ['Sanchari is a place to find travel friends and small group trips. It is not a dating service, a travel agency or a tour operator. Hosts run their own trips and are responsible for them.'] },
        { h: 'Who can use it', p: ['You must be 18 or older and give true information about yourself. One account per person.'] },
        { h: 'Payments', p: ['Sanchari does not take payments yet. You pay a host directly (for example by UPI) after they accept you. Refunds come from the host, under the refund rules shown on the trip. Keep your receipt.'] },
        { h: 'Posting trips', p: ['Anyone can submit a trip. Trips from people who are not yet approved hosts stay “Pending review” and are only visible to them until the Sanchari team checks and publishes them. Describe your trip honestly: dates, price, what’s included and the refund rules.'] },
        { h: 'Your content', p: ['You own the photos and text you post. You give Sanchari permission to show them inside the service to the people allowed to see them. Don’t post anything you don’t have the right to share.'] },
        { h: 'Safety', p: ['Meet in public places, share your plans with someone you trust, and use the in-app report and block tools. In an emergency call 112. Sanchari can’t guarantee the behaviour of any member or host.'] },
        { h: 'When we can act', p: ['We may remove content or suspend accounts that break these terms or the Community guidelines, especially for harassment, scams, fake profiles or anyone under 18.'] },
        { h: 'Liability', p: ['Sanchari is provided “as is”. To the extent the law allows, we are not liable for trips run by hosts or for what members do. Nothing here limits rights you have under Indian consumer law.'] },
        { h: 'Law', p: ['These terms are governed by the laws of India. Courts in Bengaluru, Karnataka have jurisdiction.'] },
      ]} />
  );
}
