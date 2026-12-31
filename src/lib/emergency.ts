/**
 * Region-specific emergency and crisis contacts shown in the priority flow.
 * Change these in one place when deploying to another country.
 */
export const emergencyContacts = {
  region: "Australia",
  emergency: {
    name: "Triple Zero",
    number: "000",
    tel: "000",
  },
  crisis: {
    name: "Lifeline",
    number: "13 11 14",
    tel: "131114",
  },
} as const;
