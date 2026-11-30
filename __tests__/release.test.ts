import * as assert from "assert";
import { release, Releaser } from "../src/github";
import { Config } from "../src/util";

const config: Config = {
  github_token: "token",
  github_ref: "refs/tags/v1.0.0",
  github_repository: "owner/repo",
};

const createdRelease = {
  id: 1,
  upload_url: "",
  html_url: "",
  tag_name: "v1.0.0",
};

describe("release", () => {
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("retries creating the release when the failure has no response", async () => {
    const transportError = new Error("socket hang up");
    const createRelease = jest
      .fn()
      .mockRejectedValueOnce(transportError)
      .mockResolvedValueOnce({ data: createdRelease });
    const releaser = {
      getReleaseByTag: jest.fn().mockRejectedValue({ status: 404 }),
      createRelease,
    } as unknown as Releaser;

    const result = await release(config, releaser);

    assert.deepStrictEqual(result, createdRelease);
    assert.equal(createRelease.mock.calls.length, 2);
  });

  it("gives up after exhausting retries on repeated failures without response", async () => {
    const createRelease = jest
      .fn()
      .mockRejectedValue(new Error("socket hang up"));
    const releaser = {
      getReleaseByTag: jest.fn().mockRejectedValue({ status: 404 }),
      createRelease,
    } as unknown as Releaser;

    await assert.rejects(release(config, releaser), /Too many retries/);
    assert.equal(createRelease.mock.calls.length, 3);
  });
});
