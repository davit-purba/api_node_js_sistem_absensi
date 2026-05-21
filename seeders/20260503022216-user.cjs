'use strict';
const {
  v4: uuidv4
} = require('uuid');
const bcrypt = require('bcrypt')

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('user', [
      {
      id: uuidv4(),
      username: 'admin',
      password: bcrypt.hashSync('123456', 10),
      role: 'admin',
      createdAt: new Date(),
      updatedAt: new Date()
    },
  ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('user', {});
  }
};