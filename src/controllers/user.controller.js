import User from '../../models/user.model.js';
import UserBranch from '../../models/user_branch.model.js';
import Branch from '../../models/branch.model.js';
import sequelize from '../db/sequelize.js';
import bcrypt from 'bcrypt';
import UserProfile from '../../models/user_profile.model.js';
import UserShiftSchedule from '../../models/user_shift_schedule.js';
import Shift from '../../models/shift.js';

// =================== GET ALL USERS ===================
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      include: [{
          model: Branch,
          as: "branches",
          through: {
            attributes: []
          },
        },
        {
          model: UserProfile,
          as: "userProfile",
        },
      ],
    });

    return res.status(200).json({
      success: true,
      message: 'Users fetched successfully.',
      data: users
    });

  } catch (err) {
    console.error('Error fetching users:', err);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch users.',
      error: 'Internal server error.'
    });
  }
};

// =================== GET USER BY ID ===================
export const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{
          model: Branch,
          as: "branches",
          through: {
            attributes: []
          }
        },
        {
          model: UserProfile,
          as: "userProfile",
          include: [{
            model: Shift,
            as: "shift"
          }]
        },
        {
          model: UserShiftSchedule,
          as: "shiftSchedules",
        },
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
        error: 'User not found.'
      });
    }

    const branchIds = user.branches.map(branch => branch.id);
    const workDates = user.shiftSchedules.map(workDate => {
      return {
        date: workDate.workDate,
        status: workDate.status
      }
    });

    return res.status(200).json({
      success: true,
      message: 'User fetched successfully.',
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        isActive: user.isActive,
        username: user.username,
        role: user.role,
        branchIds,
        userProfile: user.userProfile,
        shiftId: user.userProfile.shiftId,
        workDates,
      },
    });

  } catch (err) {
    console.error('Error fetching user by ID:', err);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user.',
      error: 'Internal server error.'
    });
  }
};

// =================== CREATE USER ===================
export const createUser = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      username,
      password,
      role,
      branchIds,
      shiftId,
      userProfile,
      workDates,
      statusDay
    } = req.body;

    // =========================
    // VALIDATION
    // =========================
    if (
      !username ||
      !password ||
      !role ||
      !branchIds ||
      !Array.isArray(branchIds) ||
      branchIds.length === 0
    ) {
      await t.rollback();

      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        error: "All fields are required, including at least one branch."
      });
    }

    const {
      name,
      email,
      status,
      department,
      image
    } = userProfile || {};

    // =========================
    // CHECK USERNAME
    // =========================
    const existingUser = await User.findOne({
      where: {
        username
      },
      transaction: t
    });

    if (existingUser) {
      await t.rollback();

      return res.status(409).json({
        success: false,
        message: "Username already exists.",
        error: "User with this username already exists."
      });
    }

    // =========================
    // HASH PASSWORD
    // =========================
    const hashPassword = await bcrypt.hash(
      password,
      10
    );

    // =========================
    // CREATE USER
    // =========================
    const user = await User.create({
      name,
      email,
      username,
      password: hashPassword,
      role
    }, {
      transaction: t
    });

    // =========================
    // CREATE PROFILE
    // =========================
    await UserProfile.create({
      userId: user.id,
      shiftId: shiftId,
      name,
      email,
      status,
      department,
      image
    }, {
      transaction: t
    });

    if (Array.isArray(workDates) && workDates.length > 0) {
      await UserShiftSchedule.bulkCreate(
        workDates.map((item) => ({
          userId: user.id,
          workDate: item.date,
          status: item.status,
        })), {
          transaction: t
        }
      );
    }


    // =========================
    // CREATE USER BRANCH
    // =========================
    const userBranches =
      await UserBranch.bulkCreate(
        branchIds.map((branchId) => ({
          userId: user.id,
          branchId
        })), {
          transaction: t
        }
      );

    // =========================
    // COMMIT
    // =========================
    await t.commit();

    return res.status(201).json({
      success: true,
      message: "User created successfully.",
    });

  } catch (err) {

    if (!t.finished) {
      await t.rollback();
    }

    console.error(
      "Error creating user:",
      err
    );

    return res.status(500).json({
      success: false,
      message: "Failed to create user.",
      error: "Internal server error."
    });
  }
};

// =================== UPDATE USER ===================
export const updateUser = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { id } = req.params;

    const {
      username,
      password,
      role,
      isActive,
      branchIds,
      shiftId,
      userProfile,
      workDates
    } = req.body;

    // =========================
    // VALIDATION
    // =========================
    if (
      !username ||
      !role ||
      !branchIds ||
      !Array.isArray(branchIds) ||
      branchIds.length === 0
    ) {
      await t.rollback();

      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        error: "username, role, and branchIds are required."
      });
    }

    // =========================
    // FIND USER
    // =========================
    const user = await User.findByPk(id, {
      include: [{
        model: UserProfile,
        as: "userProfile",
      }],
      transaction: t
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: "User not found.",
        error: "User not found."
      });
    }

    // =========================
    // CHECK USERNAME (kalau berubah)
    // =========================
    if (username !== user.username) {
      const existing = await User.findOne({
        where: { username },
        transaction: t
      });

      if (existing) {
        await t.rollback();

        return res.status(409).json({
          success: false,
          message: "Username already exists.",
          error: "Username already exists."
        });
      }
    }

    // =========================
    // UPDATE USER
    // =========================
    const userUpdate = {
      username,
      role,
      isActive
    };

    if (password) {
      userUpdate.password = await bcrypt.hash(password, 10);
    }

    await User.update(userUpdate, {
      where: { id },
      transaction: t
    });

    // =========================
    // UPDATE PROFILE (sinkron dengan createUser)
    // =========================
    const {
      name,
      email,
      status,
      department,
      image,
      phone
    } = userProfile || {};

    await UserProfile.update(
      {
        name,
        email,
        status,
        department,
        image,
        phone,
        shiftId
      },
      {
        where: { userId: id },
        transaction: t
      }
    );

    // =========================
    // UPDATE USER BRANCH
    // =========================
    await UserBranch.destroy({
      where: { userId: id },
      transaction: t
    });

    await UserBranch.bulkCreate(
      branchIds.map((branchId) => ({
        userId: id,
        branchId
      })),
      { transaction: t }
    );

    // =========================
    // UPDATE SHIFT SCHEDULE (SAMA DENGAN CREATE)
    // =========================
    await UserShiftSchedule.destroy({
      where: { userId: id },
      transaction: t
    });

    if (Array.isArray(workDates) && workDates.length > 0) {
      await UserShiftSchedule.bulkCreate(
        workDates.map((item) => ({
          userId: id,
          workDate: item.date,
          status: item.status
        })),
        { transaction: t }
      );
    }

    // =========================
    // COMMIT
    // =========================
    await t.commit();

    // =========================
    // GET UPDATED USER
    // =========================
    const updatedUser = await User.findByPk(id, {
      include: [
        {
          model: Branch,
          as: "branches",
          through: { attributes: [] }
        },
        {
          model: UserProfile,
          as: "userProfile"
        },
        {
          model: UserShiftSchedule,
          as: "shiftSchedules"
        }
      ]
    });

    return res.status(200).json({
      success: true,
      message: "User updated successfully.",
      data: updatedUser
    });

  } catch (err) {
    if (!t.finished) await t.rollback();

    console.error("Error updating user:", err);

    return res.status(500).json({
      success: false,
      message: "Failed to update user.",
      error: "Internal server error."
    });
  }
};
// =================== DELETE USER ===================
export const deleteUser = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      id
    } = req.params;

    const user = await User.findByPk(id, {
      transaction: t
    });

    if (!user) {
      await t.rollback();

      return res.status(404).json({
        success: false,
        message: 'User not found.',
        error: 'User not found.'
      });
    }

    // delete relation first
    await UserBranch.destroy({
      where: {
        userId: id
      },
      transaction: t
    });

    // delete profile
    await UserProfile.destroy({
      where: {
        userId: id
      },
      transaction: t
    });

    // delete user
    await user.destroy({
      transaction: t
    });

    await t.commit();

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully.',
      data: user
    });

  } catch (err) {

    if (!t.finished) {
      await t.rollback();
    }

    console.error('Error deleting user:', err);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete user.',
      error: 'Internal server error.'
    });
  }
};