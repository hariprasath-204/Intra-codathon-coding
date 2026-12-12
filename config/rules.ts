import { RuleSectionItem } from "@/types";

export const EVENT_RULES: RuleSectionItem[] = [
  {
    id: 1,
    title: "Team Rules",
    points: [
      "Each team may have a maximum of 2 members.",
      "Only one PC or laptop is permitted per team.",
      "All registered team members must collaborate exclusively on the designated workstation.",
      "Use of extra devices, mobile phones, or outside help (other teams, online sources, or AI tools) is not permitted unless the organizers allow it.",
    ],
  },
  {
    id: 2,
    title: "Contest Structure",
    points: [
      "The codeathon consists of 3 rounds, and each round contains 3 questions.",
      "The organizer will present the problem statement for each question. Teams must read it carefully, understand it, and solve it.",
    ],
  },
  {
    id: 3,
    title: "Question Selection Rules",
    points: [
      "Teams may select any one question from the current round.",
      "Once a question is selected, the team cannot switch to another question until the current one is completed.",
      "A question is complete only when the submitted code passes all test cases.",
    ],
  },
  {
    id: 4,
    title: "Coding Rules",
    points: [
      "Only C++ or Java is permitted. Teams must choose one and write their code in it.",
      "Teams must save their code manually. The organizers are not responsible for any loss of unsaved code.",
    ],
  },
  {
    id: 5,
    title: "Sample Test Cases and Console Rules",
    points: [
      "Each problem page displays Sample Test Cases, divided into two parts: Sample Input and Sample Output.",
      'Each Sample Input has a "Use" button. Clicking it automatically fills that input into the Custom Input (stdin) console, so teams do not need to type it manually.',
      "Teams may also type their own custom input into the Custom Input console to test their code.",
      "After running the code, the result appears in the Output Console. Teams must compare it with the Sample Output shown on the page.",
    ],
  },
  {
    id: 6,
    title: "Submission Rules",
    points: [
      "Teams should submit the code only after the output matches the sample output.",
      "After submission, the system checks the code against hidden test cases in the background.",
      "If all test cases pass, the team may move on to the next question.",
      "If any test case fails, the team cannot move on and must continue working on the same question until it passes.",
    ],
  },
  {
    id: 7,
    title: "Discipline and Fair Play",
    points: [
      "Any malpractice, including copying, sharing code, or tampering with the system, may lead to warning, penalty, or disqualification.",
      "Teams must follow the instructions of the coordinators and volunteers at all times.",
      "The decision of the organizing committee and judges is final and binding.",
    ],
  },
];
