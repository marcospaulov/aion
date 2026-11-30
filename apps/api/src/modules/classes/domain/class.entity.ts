export interface ClassWithCourse {
  id: string;
  institutionId: string;
  courseId: string;
  courseTitle: string;
  courseCode: string | null;
  name: string;
  term: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClassRosterMember {
  id: string;
  institutionId: string;
  classId: string;
  userId: string;
  email: string;
  fullName: string;
  createdAt: Date;
}

export interface CreateClassCommand {
  courseId: string;
  name: string;
  term?: string;
  description?: string;
}

export interface UpdateClassCommand {
  courseId?: string;
  name?: string;
  term?: string | null;
  description?: string | null;
}
