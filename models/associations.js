import User from "./user.model.js";
import Branch from "./branch.model.js";
import Attendance from "./attendance.model.js";
import VectorFace from "./vector_face.model.js";
import UserBranch from "./user_branch.model.js";
import WorkSchedule from "./work_schedule.model.js";
import Holiday from "./holiday.model.js";
import FaceAttendanceCheckIn from "./face_attendance_check_in.model.js";
import FaceAttendanceCheckOut from "./face_attendance_check_out.model.js";
import UserProfile from "./user_profile.model.js";
import Shift from "./shift.js";
import UserShiftSchedule from "./user_shift_schedule.js";

/* =========================
   USER ↔ BRANCH (MANY TO MANY)
========================= */
User.belongsToMany(Branch, {
  through: UserBranch,
  as: "branches",
  foreignKey: "userId",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

Branch.belongsToMany(User, {
  through: UserBranch,
  as: "users",
  foreignKey: "branchId",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

/* =========================
   USER ↔ ATTENDANCE (ONE TO MANY)
========================= */
User.hasMany(Attendance, {
  foreignKey: "userId",
  as: "attendances",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

Attendance.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

/* =========================
   USER ↔ VECTOR FACE (ONE TO MANY)
========================= */
User.hasMany(VectorFace, {
  foreignKey: "userId",
  as: "vectorFaces",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

VectorFace.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

/* =========================
   WORK SCHEDULE ↔ BRANCH & USER
========================= */
Branch.hasMany(WorkSchedule, {
  foreignKey: "branchId",
  as: "schedules",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

User.hasMany(WorkSchedule, {
  foreignKey: "userId",
  as: "schedules",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

/* =========================
   HOLIDAY ↔ BRANCH
========================= */
Branch.hasMany(Holiday, {
  foreignKey: "branchId",
  as: "holidays",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

/* =========================
   ATTENDANCE ↔ FACE ATTENDANCE (ONE TO MANY)
========================= */
Attendance.hasMany(FaceAttendanceCheckIn, {
  foreignKey: "attendanceId",
  as: "faceCheckIns",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

FaceAttendanceCheckIn.belongsTo(Attendance, {
  foreignKey: "attendanceId",
  as: "attendance",
});

Attendance.hasMany(FaceAttendanceCheckOut, {
  foreignKey: "attendanceId",
  as: "faceCheckOuts",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

FaceAttendanceCheckOut.belongsTo(Attendance, {
  foreignKey: "attendanceId",
  as: "attendance",
});


User.hasOne(UserProfile, {
  as: "userProfile",
  foreignKey: "userId"
});
UserProfile.belongsTo(User, {
  foreignKey: "userId",
  as: "user"
});
/* =========================
   EXPORT MODELS
========================= */

UserProfile.belongsTo(Shift, {
  foreignKey: "shiftId",
  as: "shift",
  onDelete: "SET NULL",
  onUpdate: "CASCADE",
});

Shift.hasMany(UserProfile, {
  foreignKey: "shiftId",
  as: "userProfiles",
});

User.hasMany(UserShiftSchedule, {
  foreignKey: "userId",
  as: "shiftSchedules",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

UserShiftSchedule.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

Shift.hasMany(Attendance, {
  foreignKey: "shiftId",
  as: "attendances",
  onDelete: "SET NULL",
  onUpdate: "CASCADE",
});

Attendance.belongsTo(Shift, {
  foreignKey: "shiftId",
  as: "shift",
});

export {
  User,
  Branch,
  Attendance,
  VectorFace,
  UserBranch,
  WorkSchedule,
  Holiday,
  FaceAttendanceCheckIn,
  FaceAttendanceCheckOut,
  UserProfile,
  Shift,
  UserShiftSchedule
};