import { dateEntryProblem } from "./DatePickerField";

describe("dateEntryProblem", () => {
  it("stays quiet while the date is still being typed", () => {
    expect(dateEntryProblem("", "", "")).toBeNull();
    expect(dateEntryProblem("07", "03", "19")).toBeNull();
  });
  it("accepts a real past date, including 29 Feb in a leap year", () => {
    expect(dateEntryProblem("07", "03", "1990")).toBeNull();
    expect(dateEntryProblem("29", "02", "2000")).toBeNull();
  });
  it("explains each way a date can be wrong", () => {
    expect(dateEntryProblem("10", "13", "1990")).toMatch(/Month/);
    expect(dateEntryProblem("31", "04", "1990")).toMatch(/does not exist/);
    expect(dateEntryProblem("29", "02", "1999")).toMatch(/does not exist/);
    expect(dateEntryProblem("01", "01", "1850")).toMatch(/1900/);
    expect(dateEntryProblem("01", "01", String(new Date().getFullYear() + 1))).toMatch(/future/);
  });
});
