
const request = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");

const req = request(app);

describe("lab testing:", () => {
  let userInDB, token, todoInDB;

  beforeAll(async () => {
    let myUser = {
      name: "ahmed hassan",
      email: "ahmed@gmail.com",
      password: "abc123",
    };

    let res1 = await req.post("/user/signup").send(myUser);
    userInDB = res1.body.data;

    let res2 = await req.post("/user/login").send(myUser);
    token = res2.body.token;

    let res3 = await req
      .post("/todo")
      .send({ title: "lab todo" })
      .set({ authorization: token });
    todoInDB = res3.body.data;
  });

  describe("users routes:", () => {
    // Note: user name must be sent in req query not req params
    it("req to get(/search) ,expect to get the correct user with his name", async () => {
      let res = await req.get("/user/search").query({ name: "ahmed hassan" });
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("ahmed hassan");
    });

    it("req to get(/search) with invalid name ,expect res status and res message to be as expected", async () => {
      let res = await req.get("/user/search").query({ name: "not a real user" });
      expect(res.status).toBe(200);
      expect(res.body.message).toContain("There is no user with name:");
    });

    it("req to delete(/) ,expect res status to be 200 and a message sent in res", async () => {
      let res = await req.delete("/user");
      expect(res.status).toBe(200);
      expect(res.body.message).toContain("deleted successfully");
    });
  });

  describe("todos routes:", () => {
    it("req to patch(/) with id only ,expect res status and res message to be as expected", async () => {
      let res = await req
        .patch(`/todo/${todoInDB._id}`)
        .send({})
        .set({ authorization: token });
      expect(res.status).toBe(400);
      expect(res.body.message).toContain("must provide title and id");
    });

    it("req to patch(/) with id and title ,expect res status and res to be as expected", async () => {
      let res = await req
        .patch(`/todo/${todoInDB._id}`)
        .send({ title: "updated lab todo" })
        .set({ authorization: token });
      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe("updated lab todo");
    });

    it("req to get( /user) ,expect to get all user's todos", async () => {
      // Re-signup since users were deleted above, then re-login and create a todo
      let myUser = {
        name: "sara ahmed",
        email: "sara@gmail.com",
        password: "abc123",
      };
      let res1 = await req.post("/user/signup").send(myUser);
      let res2 = await req.post("/user/login").send(myUser);
      let newToken = res2.body.token;

      await req
        .post("/todo")
        .send({ title: "sara todo" })
        .set({ authorization: newToken });

      let res = await req.get("/todo/user").set({ authorization: newToken });
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("req to get( /user) ,expect to not get any todos for user hasn't any todo", async () => {
      let myUser = {
        name: "new user",
        email: "newuser@gmail.com",
        password: "abc123",
      };
      await req.post("/user/signup").send(myUser);
      let res2 = await req.post("/user/login").send(myUser);
      let newToken = res2.body.token;

      let res = await req.get("/todo/user").set({ authorization: newToken });
      expect(res.status).toBe(200);
      expect(res.body.message).toContain("Couldn't find any todos");
    });
  });

  afterAll(async () => {
    await clearDatabase();
  });
});