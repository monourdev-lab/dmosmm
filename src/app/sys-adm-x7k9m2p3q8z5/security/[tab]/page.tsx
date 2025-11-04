import { redirect } from 'next/navigation';

const validTabs = new Set(['overview', 'monitoring', 'audit', 'privacy', '2fa', 'settings']);

export default function SecurityTabRedirect({ params }: { params: { tab: string } }) {
  const tab = params.tab;

  if (!validTabs.has(tab)) {
    redirect('/sys-adm-x7k9m2p3q8z5/security');
  }

  redirect(`/sys-adm-x7k9m2p3q8z5/security?tab=${tab}`);
}