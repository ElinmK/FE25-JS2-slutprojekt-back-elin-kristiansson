import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";

// Typdefinitioner
interface Member {
  id: number;
  name: string;
  category: string;
}

interface Assignment {
  id: number;
  title: string;
  description: string;
  category: string;
  status: string;
  assignedto: string | null;
  timestamp: string;
}

interface Data {
  members: Member[];
  assignments: Assignment[];
}

// Skapa express-app och middleware
const app = express();
app.use(cors());
app.use(express.json());

// Datafil
const DATA_FILE = path.join(__dirname, "../data.json");

// Hjälpfunktioner

// Typkontroller
function isMember(obj: any): obj is Member {
  return (
    obj &&
    typeof obj.id === "number" &&
    typeof obj.name === "string" &&
    typeof obj.category === "string"
  );
}

function isAssignment(obj: any): obj is Assignment {
  return (
    obj &&
    typeof obj.id === "number" &&
    typeof obj.title === "string" &&
    typeof obj.description === "string" &&
    typeof obj.category === "string" &&
    typeof obj.status === "string" &&
    (typeof obj.assignedto === "string" || obj.assignedto === null) &&
    typeof obj.timestamp === "string"
  );
}

function isData(obj: any): obj is Data {
  return (
    obj &&
    Array.isArray(obj.members) &&
    obj.members.every(isMember) &&
    Array.isArray(obj.assignments) &&
    obj.assignments.every(isAssignment)
  );
}

// Läs och skriv data
function readData(): Data {
  const json = fs.readFileSync(DATA_FILE, "utf-8");
  const parsed = JSON.parse(json);
  if (!isData(parsed)) {
    throw new Error("Invalid data.json structure");
  }
  return parsed;
}

function writeData(data: Data): void {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Valideringsfunktioner
function isString(value: unknown): value is string {
  return typeof value === "string";
}

// Routes

// Hämta alla medlemmar
app.get("/members", (req, res) => {
  const data = readData();
  res.json(data.members);
});

// Hämta alla uppgifter
app.get("/assignments", (req, res) => {
  const data = readData();
  res.json(data.assignments);
});

// Lägg till ny medlem
app.post("/members", (req, res) => {
  const { name, category } = req.body;

  if (!isString(name) || !isString(category)) {
    return res.status(400).json({ message: "Invalid member data" });
  }

  const data = readData();
  const newMember: Member = {
    id: data.members.length + 1,
    name,
    category
  };

  data.members.push(newMember);
  writeData(data);
  res.status(201).json(newMember);
});

// Lägg till ny uppgift
app.post("/assignments", (req, res) => {
  const { title, description, category } = req.body;

  if (!isString(title) || !isString(description) || !isString(category)) {
    return res.status(400).json({ message: "Invalid assignment data" });
  }

  const data = readData();
  const newAssignment: Assignment = {
    id: data.assignments.length + 1,
    title,
    description,
    category,
    status: "new",
    assignedto: null,
    timestamp: new Date().toISOString()
  };

  data.assignments.push(newAssignment);
  writeData(data);
  res.status(201).json(newAssignment);
});

// Uppdatera uppgift (status / assignedto)
app.put("/assignments/:id", (req, res) => {
  const data = readData();
  const assignment = data.assignments.find(a => a.id === +req.params.id);
  if (!assignment) return res.status(404).json({ message: "Assignment not found" });

  const { status, assignedto } = req.body;

  if (status && !isString(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  if (assignedto && !isString(assignedto)) {
    return res.status(400).json({ message: "Invalid assignedto" });
  }

  // Kontrollera kategori innan uppdrag till medlem
  if (assignedto) {
    const member = data.members.find(m => m.name === assignedto);
    if (!member) return res.status(400).json({ message: "Member not found" });
    if (member.category !== assignment.category) {
      return res.status(400).json({ message: "Member category does not match task" });
    }
  }

  assignment.status = status ?? assignment.status;
  assignment.assignedto = assignedto ?? assignment.assignedto;

  writeData(data);
  res.json(assignment);
});

// Radera uppgift
app.delete("/assignments/:id", (req, res) => {
  const data = readData();
  data.assignments = data.assignments.filter(a => a.id !== +req.params.id);
  writeData(data);
  res.status(204).send();
});

// Starta servern
const PORT = 3001;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));