import type { IUser } from '../models/User.js';
import type { IJoiningInformation } from '../models/JoiningInformation.js';

export function toOwnUserDto(user: IUser) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    linkedinUrl: user.linkedinUrl || '',
    collegeName: user.collegeName,
    avatarUrl: user.avatarUrl || '',
    role: user.role,
    hasReceivedOfferLetter: Boolean(user.hasReceivedOfferLetter),
    offerRole: user.hasReceivedOfferLetter ? user.offerRole || '' : '',
    emailVerified: user.emailVerified,
    isProfileHidden: user.isProfileHidden,
    joiningBatch: user.joiningBatch,
    blockedUsers: (user.blockedUsers || []).map((id) => id.toString()),
    createdAt: user.createdAt,
  };
}

export function toJoiningDto(joining: IJoiningInformation | null) {
  if (!joining) return null;
  return {
    id: joining._id.toString(),
    userId: joining.userId.toString(),
    joiningBatch: joining.joiningBatch,
    joiningDate: joining.joiningDate,
    location: joining.location,
    contactVisibility: {
      linkedin: Boolean(joining.contactVisibility?.linkedin),
      email: Boolean(joining.contactVisibility?.email),
      phone: Boolean(joining.contactVisibility?.phone),
    },
    isShared: joining.isShared,
    sharedAt: joining.sharedAt ?? null,
    updatedAt: joining.updatedAt,
  };
}

export function toDirectoryStudentDto(student: IUser, joining: IJoiningInformation) {
  const contacts: {
    linkedinUrl?: string;
    email?: string;
    phoneNumber?: string;
  } = {};

  if (joining.contactVisibility?.linkedin && student.linkedinUrl) {
    contacts.linkedinUrl = student.linkedinUrl;
  }
  if (joining.contactVisibility?.email) {
    contacts.email = student.email;
  }
  if (joining.contactVisibility?.phone) {
    contacts.phoneNumber = student.phoneNumber;
  }

  return {
    id: student._id.toString(),
    fullName: student.fullName,
    collegeName: student.collegeName,
    avatarUrl: student.avatarUrl || '',
    joiningDate: joining.joiningDate,
    location: joining.location,
    joiningBatch: joining.joiningBatch,
    hasReceivedOfferLetter: Boolean(student.hasReceivedOfferLetter),
    offerRole: student.hasReceivedOfferLetter ? student.offerRole || '' : '',
    contacts,
  };
}

export function toAdminStudentDto(student: IUser, joining: IJoiningInformation | null) {
  return {
    id: student._id.toString(),
    fullName: student.fullName,
    email: student.email,
    phoneNumber: student.phoneNumber,
    linkedinUrl: student.linkedinUrl || '',
    collegeName: student.collegeName,
    avatarUrl: student.avatarUrl || '',
    role: student.role,
    hasReceivedOfferLetter: Boolean(student.hasReceivedOfferLetter),
    offerRole: student.hasReceivedOfferLetter ? student.offerRole || '' : '',
    emailVerified: student.emailVerified,
    isProfileHidden: student.isProfileHidden,
    isSuspended: student.isSuspended,
    joiningBatch: student.joiningBatch,
    createdAt: student.createdAt,
    joining: toJoiningDto(joining),
  };
}
