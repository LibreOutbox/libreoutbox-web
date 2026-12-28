import packageJson from "@/../package.json";
import { readExposedVersion } from "./exposed-version";

describe("readExposedVersion", () => {
  it.each([[undefined], [""], ["true"], [" TRUE "]])(
    "given LIBREOUTBOX_VERSIONS_ENABLED %j, when reading, then the version is exposed",
    (value) => {
      // WHEN
      const version = readExposedVersion({ LIBREOUTBOX_VERSIONS_ENABLED: value });

      // THEN
      expect(version).toBe(packageJson.version);
    },
  );

  it.each([["false"], ["False"]])(
    "given LIBREOUTBOX_VERSIONS_ENABLED %j, when reading, then no version is exposed",
    (value) => {
      // WHEN
      const version = readExposedVersion({ LIBREOUTBOX_VERSIONS_ENABLED: value });

      // THEN
      expect(version).toBeNull();
    },
  );

  it("given an unknown value, when reading, then it throws a configuration error", () => {
    // WHEN
    const read = () => readExposedVersion({ LIBREOUTBOX_VERSIONS_ENABLED: "off" });

    // THEN
    expect(read).toThrow(/LIBREOUTBOX_VERSIONS_ENABLED/);
  });
});
