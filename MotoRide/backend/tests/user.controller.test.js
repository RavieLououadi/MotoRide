const assert = require("node:assert/strict");
const test = require("node:test");
const userService = require("../src/services/user.service");
const userController = require("../src/controllers/user.controller");

test("profile reads do not write personal data to application logs", async () => {
  const originalGetProfile = userService.getProfile;
  const originalConsoleLog = console.log;
  const loggedValues = [];

  userService.getProfile = async () => ({
    email: "private@example.test",
    telephone: "+33123456789",
    numero_permis: "PRIVATE-LICENSE"
  });
  console.log = (...values) => loggedValues.push(values);

  const res = {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };

  try {
    await userController.getProfile(
      { user: { id_utilisateur: "42" } },
      res
    );

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.user.email, "private@example.test");
    assert.deepEqual(loggedValues, []);
  } finally {
    userService.getProfile = originalGetProfile;
    console.log = originalConsoleLog;
  }
});
