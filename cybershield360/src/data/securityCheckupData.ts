export interface CheckupItem {
  id: string;
  topic:
    | 'Password practices'
    | 'Multi-factor authentication'
    | 'Account recovery'
    | 'Software updates'
    | 'Backup practices'
    | 'Safe browsing'
    | 'Privacy settings'
    | 'Device security awareness';
  title: string;
  guidance: string;
  priority: 'Essential' | 'Recommended';
}

export const SECURITY_CHECKUP_ITEMS: CheckupItem[] = [
  {
    id: 'chk-pw-unique',
    topic: 'Password practices',
    title: 'Use unique passwords for every critical account',
    guidance: 'Avoid reusing passwords across email, banking, academic portals, and social media.',
    priority: 'Essential',
  },
  {
    id: 'chk-pw-manager',
    topic: 'Password practices',
    title: 'Store credentials in a reputable password manager',
    guidance: 'Use long randomly generated passwords (14+ characters) without needing to memorize each one.',
    priority: 'Recommended',
  },
  {
    id: 'chk-mfa-email',
    topic: 'Multi-factor authentication',
    title: 'Enable MFA on primary email and cloud storage accounts',
    guidance: 'Prefer authenticator apps or hardware security keys (FIDO2) over SMS when available.',
    priority: 'Essential',
  },
  {
    id: 'chk-mfa-finance',
    topic: 'Multi-factor authentication',
    title: 'Enable MFA on banking, institutional, and developer accounts',
    guidance: 'Verify that MFA prompts cannot be approved accidentally.',
    priority: 'Essential',
  },
  {
    id: 'chk-rec-codes',
    topic: 'Account recovery',
    title: 'Save offline MFA backup/recovery codes securely',
    guidance: 'Keep backup codes in a safe physical location or encrypted vault in case a phone is lost.',
    priority: 'Essential',
  },
  {
    id: 'chk-rec-email',
    topic: 'Account recovery',
    title: 'Verify recovery email addresses and phone numbers are current',
    guidance: 'Remove outdated phone numbers or secondary emails you no longer control.',
    priority: 'Recommended',
  },
  {
    id: 'chk-upd-os',
    topic: 'Software updates',
    title: 'Enable automatic OS and browser security updates',
    guidance: 'Prompt patching closes actively exploited vulnerabilities in browsers and operating systems.',
    priority: 'Essential',
  },
  {
    id: 'chk-upd-apps',
    topic: 'Software updates',
    title: 'Remove unused browser extensions and outdated software',
    guidance: 'Fewer extensions and legacy apps reduce your browser and workstation attack surface.',
    priority: 'Recommended',
  },
  {
    id: 'chk-bak-321',
    topic: 'Backup practices',
    title: 'Maintain offline or immutable backups of important files',
    guidance: 'Follow the 3-2-1 approach: 3 copies, 2 media types, 1 offsite or disconnected from ransomware reach.',
    priority: 'Essential',
  },
  {
    id: 'chk-bak-test',
    topic: 'Backup practices',
    title: 'Periodically verify that backups can actually be restored',
    guidance: 'An untested backup may fail when needed during hardware failure or data loss.',
    priority: 'Recommended',
  },
  {
    id: 'chk-brw-https',
    topic: 'Safe browsing',
    title: 'Verify domain spelling and HTTPS before entering credentials',
    guidance: 'Use bookmarks for sensitive portals rather than clicking urgent links in messages.',
    priority: 'Essential',
  },
  {
    id: 'chk-prv-apps',
    topic: 'Privacy settings',
    title: 'Audit connected third-party OAuth apps and social privacy',
    guidance: 'Revoke access for apps or integrations you no longer actively use.',
    priority: 'Recommended',
  },
  {
    id: 'chk-dev-lock',
    topic: 'Device security awareness',
    title: 'Use full-disk encryption and strong device screen locks',
    guidance: 'Enable FileVault/BitLocker and short auto-lock timeouts on laptops and phones.',
    priority: 'Essential',
  },
  {
    id: 'chk-dev-av',
    topic: 'Device security awareness',
    title: 'Keep built-in endpoint protection / firewall enabled',
    guidance: 'Ensure Windows Defender / macOS Gatekeeper and system firewalls remain active.',
    priority: 'Essential',
  },
];
