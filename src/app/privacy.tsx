import { DocPage } from '@/components/DocPage';
import { SUPPORT_EMAIL } from '@/lib/config';

const contact = SUPPORT_EMAIL ? `write to ${SUPPORT_EMAIL}` : 'use the Help page in the app';

export default function Privacy() {
  return (
    <DocPage kicker="Privacy policy" title="Your data, plainly." intro="Sanchari helps adults in India find weekend travel friends. This page explains what we collect, why, who can see it and how to remove it. It is written with India’s Digital Personal Data Protection Act, 2023 (DPDP Act) in mind."
      sections={[
        { h: 'What we collect', p: [[
          'Account: your email address (used to send sign-in codes). A phone number once phone sign-in launches.',
          'Profile: first name, photo, age (stored as a birth date), area and city, occupation, bio, travel styles, interests, languages, places you’ve been, budget range, prompts and an optional rider card.',
          'Activity: trips you post, save or ask to join, Sanchari requests, connections, blocks and reports you make.',
          'Photos you upload: your profile photo and trip cover photos.',
          'Technical: basic logs our hosting providers keep to run and secure the service (for example IP address and browser type).',
        ]] },
        { h: 'Why we use it', p: [[
          'To run your account and sign you in.',
          'To show your card to other members and work out your travel match.',
          'To let hosts review join requests and run safe trips.',
          'To keep the community safe: reviewing reports, blocking abuse, and helping in an emergency.',
        ], 'We do not sell your data and we do not show third-party ads.'] },
        { h: 'Who can see what', p: [[
          'Anyone signed in: your first name, photo and badges (your “card”).',
          'Your Sanchaaris, people on the same trip, or everyone if you switch your profile to public: your bio, prompts, travel style and other details.',
          'Only you: your birth date, email and emergency contacts. Sanchari staff see emergency contacts only while you have an active SOS.',
          'Signed-out visitors: open trips and approved hosts’ cards only.',
        ], 'Privacy rules are enforced by the database itself (row level security), not just by the app screens.'] },
        { h: 'Where it’s stored', p: ['Data is stored with Supabase (database, sign-in and photo storage) and the website is served by Vercel. These providers may process data outside India under their own safeguards.'] },
        { h: 'How long we keep it', p: ['We keep your data while your account is active. If you delete your account it is hidden from everyone straight away, and fully erased within 30 days unless the law requires us to keep part of it (for example a safety report under investigation).'] },
        { h: 'Your rights', p: ['You can see and edit your profile at any time, delete your account from Profile → Delete account, and ask us for a copy of your data, a correction or full erasure. To do that, ' + contact + '. We reply within 30 days.'] },
        { h: 'Age', p: ['Sanchari is only for people aged 18 and over. We remove accounts we believe belong to someone younger.'] },
        { h: 'Changes', p: ['If we change this policy in a way that matters, we’ll tell you in the app before it applies.'] },
      ]} />
  );
}
