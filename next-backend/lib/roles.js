export const ROLES = ['ADVOCATE', 'JUDGE', 'COURT_STAFF', 'RESEARCHER']

// Which professional profile fields each role can save. Kept in sync with
// react-frontend/src/lib/roles.js, which shows the same fields on the form.
export const ROLE_PROFILE_FIELDS = {
  ADVOCATE: ['barNumber', 'barCouncilState', 'courtName', 'specialization', 'languagesKnown', 'phone', 'officeAddress', 'enrollmentYear', 'bio'],
  JUDGE: ['designation', 'courtName', 'phone', 'officeAddress', 'enrollmentYear', 'bio'],
  COURT_STAFF: ['designation', 'courtName', 'phone', 'officeAddress', 'enrollmentYear'],
  RESEARCHER: ['institution', 'specialization', 'languagesKnown', 'phone', 'enrollmentYear', 'bio'],
  ADMIN: ['designation', 'phone'],
}

export const PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  emailVerified: true,
  barNumber: true,
  barCouncilState: true,
  courtName: true,
  designation: true,
  specialization: true,
  institution: true,
  languagesKnown: true,
  phone: true,
  officeAddress: true,
  bio: true,
  enrollmentYear: true,
  createdAt: true,
  updatedAt: true,
}
