export const ROLES = ['ADVOCATE', 'JUDGE', 'COURT_STAFF', 'RESEARCHER']

export const PROFILE_FIELD_META = {
  barNumber: { label: 'Bar Council Enrollment No.', placeholder: 'e.g. D/1234/2015' },
  barCouncilState: { label: 'State Bar Council', placeholder: 'e.g. Bar Council of Punjab & Haryana' },
  courtName: { label: 'Court', placeholder: 'e.g. District Court, Jalandhar' },
  designation: { label: 'Designation', placeholder: 'e.g. Additional District Judge' },
  specialization: { label: 'Area of Practice', placeholder: 'e.g. Criminal Law' },
  institution: { label: 'Institution / Organization', placeholder: 'e.g. National Law University' },
  languagesKnown: { label: 'Languages Known', placeholder: 'e.g. Hindi, Punjabi, English' },
  phone: { label: 'Phone Number', placeholder: 'e.g. 98765 43210' },
  officeAddress: { label: 'Office / Chamber Address', placeholder: 'e.g. Chamber No. 12, District Court Complex' },
  enrollmentYear: { label: 'Member Since (Year)', placeholder: 'e.g. 2015' },
  bio: { label: 'About', placeholder: 'A short professional bio...', multiline: true },
}

export const ROLE_META = {
  ADVOCATE: {
    label: 'Advocate',
    tagline: 'Track your filed cases, generate AI summaries and manage your hearing dates.',
    profileFields: [
      'barNumber', 'barCouncilState', 'courtName', 'specialization',
      'languagesKnown', 'phone', 'officeAddress', 'enrollmentYear', 'bio',
    ],
    recentCasesHeading: 'Recent Cases',
    recentCasesNote: 'Your latest uploaded judgments',
    primaryAction: { label: 'Upload Judgment', href: '/upload', emoji: '⬆️' },
    secondaryAction: { label: 'Schedule Hearing', href: '/hearings', emoji: '📅' },
  },
  JUDGE: {
    label: 'Judge',
    tagline: 'Review matters pending before you and keep track of your sitting calendar.',
    profileFields: ['designation', 'courtName', 'phone', 'officeAddress', 'enrollmentYear', 'bio'],
    recentCasesHeading: 'Matters Before Me',
    recentCasesNote: 'Cases listed under your account',
    primaryAction: { label: 'View Hearing Calendar', href: '/hearings', emoji: '📅' },
    secondaryAction: { label: 'Review Matters', href: '/cases', emoji: '📁' },
  },
  COURT_STAFF: {
    label: 'Court Staff',
    tagline: 'Keep case records up to date and manage the hearing schedule.',
    profileFields: ['designation', 'courtName', 'phone', 'officeAddress', 'enrollmentYear'],
    recentCasesHeading: 'Case Records',
    recentCasesNote: 'Recently added judgment records',
    primaryAction: { label: 'Upload Judgment', href: '/upload', emoji: '⬆️' },
    secondaryAction: { label: 'Manage Hearings', href: '/hearings', emoji: '📅' },
  },
  RESEARCHER: {
    label: 'Researcher',
    tagline: 'Study citations, legal principles and similar judgments across your case library.',
    profileFields: ['institution', 'specialization', 'languagesKnown', 'phone', 'enrollmentYear', 'bio'],
    recentCasesHeading: 'Case Library',
    recentCasesNote: 'Judgments available for research',
    primaryAction: { label: 'Browse Case Library', href: '/cases', emoji: '📁' },
    secondaryAction: { label: 'Upload Judgment', href: '/upload', emoji: '⬆️' },
  },
  ADMIN: {
    label: 'Admin',
    tagline: 'Manage users and keep an eye on overall platform activity.',
    profileFields: ['designation', 'phone'],
    recentCasesHeading: 'Recent Cases',
    recentCasesNote: 'Your latest uploaded judgments',
    primaryAction: { label: 'Upload Judgment', href: '/upload', emoji: '⬆️' },
    secondaryAction: { label: 'Open Admin Panel', href: '/admin', emoji: '🛡️' },
  },
}

export function roleMeta(role) {
  return ROLE_META[role] || ROLE_META.ADVOCATE
}
