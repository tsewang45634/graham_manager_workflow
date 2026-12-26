/** Short help for each page. `open` pages show it until the owner presses "I understand". */
export interface Guide { what: string; steps: [string, string, string]; open: boolean }

export const GUIDES: Record<string, Guide> = {
  "/": { open: true, what: "This page shows how your business is doing", steps: ["Look at the purple box. It tells you what to do next.", "Press an arrow on a card to see more.", "Press a person's name to see everything about them."] },
  "/leads": { open: true, what: "This page tells you who to call", steps: ["Start with the Hot people at the top.", "Press Call or WhatsApp to talk to them.", "Press Book visit when they want to see a home."] },
  "/pipeline": { open: true, what: "This page shows how close each person is to yes", steps: ["Find the person.", "Drag them to a new step, or choose it under Step.", "Press Open to see more about them."] },
  "/visits": { open: true, what: "This page shows who will come to see a home", steps: ["We remind each person 24 hours and 1 hour before.", "After the visit, press They came or Did not come.", "Press Change time if the day does not work."] },
  "/follow-ups": { open: true, what: "These messages go out for you", steps: ["Read each message.", "Press Change the words to write it your way.", "Press Turn off if you do not want one."] },
  "/reports": { open: true, what: "This page shows which ads work", steps: ["The top line says where your best visits come from.", "Longer bars mean more people.", "Read the AI's advice before you spend more."] },
  "/setup": { open: false, what: "Tell the AI about your business", steps: ["Write your name, area and prices.", "Press everything your apartments have.", "Press Next at the bottom."] },
  "/offer": { open: false, what: "Pick a reason for people to call you", steps: ["Read the three ideas.", "Press Choose this on the best one.", "Press Next at the bottom."] },
  "/marketing": { open: false, what: "Check what the AI made for you", steps: ["Look at the web page, the ad and the reel.", "Press Change the words if something is wrong.", "Press Yes, approve it when it is good."] },
  "/buyer": { open: false, what: "See what your customers see", steps: ["Press See prices on the phone.", "Send the form.", "Choose a time and watch the points go up."] },
};
