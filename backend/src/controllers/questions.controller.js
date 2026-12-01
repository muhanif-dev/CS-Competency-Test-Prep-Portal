import mongoose from 'mongoose';
import DatabaseQuestion from "../models/DatabaseQuestion.js";
import CybersecurityQuestion from "../models/CybersecurityQuestion.js";
import OperatingSystemQuestion from "../models/operatingSystemQuestion.js";
import ComputerNetworksQuestion from '../models/ComputerNetworksQuestion.js';
import WebDevelopmentQuestion from '../models/WebDevelopmentQuestion.js';
import ProblemSolvingQuestion from '../models/ProblemSolvingQuestion.js';
import ProgrammingQuestion from '../models/ProgrammingQuestion.js';
import SoftwareEngineeringQuestion from '../models/SoftwareEngineeringQuestion.js';
import AiMlQuestion from '../models/AiMlQuestion.js';
import DsaQuestion from '../models/DsaQuestion.js';
import { getQuestionBatch, shuffleArray, SUBJECT_MAP } from '../utils/questionPool.js';

const MAX_QUESTIONS = 100;
const PRACTICE_DIFFICULTIES = ["Easy", "Medium", "Hard", "Mixed"];

const questionModels = {
  databases: DatabaseQuestion,
  "cyber-security": CybersecurityQuestion,
  "operating-systems": OperatingSystemQuestion,
  'computer-networks': ComputerNetworksQuestion,
  'web-development': WebDevelopmentQuestion,
  'problem-solving-analytical-skills': ProblemSolvingQuestion,
  'programming-cpp-java-python': ProgrammingQuestion,
  'software-engineering': SoftwareEngineeringQuestion,
  'ai-machine-learning-data-analytics': AiMlQuestion,
  'data-structures-algorithms': DsaQuestion,
};

function formatPracticeQuiz(batch, difficulty) {
  const questions = batch.questions.map((question, index) => ({
    id: `q${index + 1}`,
    question: question.question,
    options: question.options,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation || "",
    difficulty: question.difficulty,
    competencyName: question.competencyName,
    competencyId: question.competencyId,
  }));

  return {
    questions,
    meta: {
      competencyId: batch.competencyId,
      competencyArea: batch.competencyName,
      numberOfQuestions: questions.length,
      difficulty,
      source: "database",
      generatedAt: Date.now(),
    },
  };
}

export async function getRandomQuiz(req, res) {
  const { competencyId, difficulty = "Mixed" } = req.query;
  const count = Math.min(Math.max(parseInt(req.query.count, 10) || 10, 1), MAX_QUESTIONS);
  const isFullMock = competencyId === "all" || competencyId === "all-subjects";

  if (typeof competencyId !== "string" || !competencyId) {
    return res.status(400).json({ error: "A competency area is required to generate a quiz." });
  }

  if (!PRACTICE_DIFFICULTIES.includes(difficulty)) {
    return res.status(400).json({ error: "Select a valid practice quiz difficulty." });
  }

  if (!isFullMock && !Object.hasOwn(questionModels, competencyId)) {
    return res.status(404).json({ error: "Quiz generation is not currently available for this subject." });
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const match = difficulty === "Mixed" ? {} : { difficulty };
      const sampleQuestions = (model, size) => model.aggregate([
        { $match: match },
        { $sample: { size } },
      ]);

      if (isFullMock) {
        const models = Object.values(questionModels);
        const perSubject = Math.ceil(count / models.length);
        const sampled = (await Promise.all(models.map((model) => sampleQuestions(model, perSubject)))).flat();
        if (sampled.length >= count) {
          const questions = shuffleArray(sampled).slice(0, count);
          return res.json(formatPracticeQuiz({
            questions,
            competencyId: "all",
            competencyName: "All Subjects (Full Mock Test)",
          }, difficulty));
        }
      } else {
        const model = questionModels[competencyId];
        const available = await model.countDocuments(match);

        if (available >= count) {
          const questions = await sampleQuestions(model, count);
          return res.json(formatPracticeQuiz({
            questions,
            competencyId,
            competencyName: SUBJECT_MAP[competencyId].name,
          }, difficulty));
        }

        if (available > 0 || (difficulty !== "Mixed" && await model.exists({}))) {
          return res.status(400).json({
            error: `Only ${available} practice questions are currently available for this subject. Reduce the question count or select a different difficulty.`,
          });
        }
      }
    } catch (error) {
      console.warn("Practice quiz database query failed, using bundled questions:", error.message);
    }
  }

  try {
    const batch = await getQuestionBatch({ competencyId, count, difficulty });
    return res.json(formatPracticeQuiz(batch, difficulty));
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
}

export async function getSubjectsSummary(req, res) {
  try {
    const summary = [];

    const subjectConfigs = [
      { id: 'databases', name: 'Databases', model: DatabaseQuestion },
      { id: 'cyber-security', name: 'Cyber Security', model: CybersecurityQuestion },
      { id: 'operating-systems', name: 'Operating Systems', model: OperatingSystemQuestion },
      { id: 'computer-networks', name: 'Computer Networks and Cloud Computing', model: ComputerNetworksQuestion },
      { id: 'web-development', name: 'Web Development', model: WebDevelopmentQuestion },
      { id: 'problem-solving-analytical-skills', name: 'Problem Solving and Analytical Skills', model: ProblemSolvingQuestion },
      { id: 'programming-cpp-java-python', name: 'Programming (C++/Java/Python)', model: ProgrammingQuestion },
      { id: 'software-engineering', name: 'Software Engineering', model: SoftwareEngineeringQuestion },
      { id: 'ai-machine-learning-data-analytics', name: 'AI / Machine Learning and Data Analytics', model: AiMlQuestion },
      { id: 'data-structures-algorithms', name: 'Data Structures & Algorithms', model: DsaQuestion },
    ];

    if (mongoose.connection.readyState !== 1) {
      for (const cfg of subjectConfigs) {
        const count = SUBJECT_MAP[cfg.id]?.questions?.length || 0;
        summary.push({
          _id: cfg.id,
          competencyName: cfg.name,
          count,
        });
      }
      return res.json(summary);
    }

    for (const cfg of subjectConfigs) {
      const count = await cfg.model.countDocuments();
      summary.push({
        _id: cfg.id,
        competencyName: cfg.name,
        count: count > 0 ? count : (SUBJECT_MAP[cfg.id]?.questions?.length || 0),
      });
    }

    return res.json(summary);
  } catch (err) {
    console.warn("Summary Mongo error, using fallback counts:", err.message);
    const summary = Object.entries(SUBJECT_MAP).map(([id, info]) => ({
      _id: id,
      competencyName: info.name,
      count: info.questions.length,
    }));
    return res.json(summary);
  }
}

// POST /api/questions
export async function createQuestion(req, res) {
  try {
    const { competencyId } = req.body;
    const QuestionModel = questionModels[competencyId];

    if (!QuestionModel) {
      return res.status(400).json({
        error: `The selected competency area is not supported.`,
      });
    }

    const question = await QuestionModel.create(req.body);
    return res.status(201).json(question);
  } catch (err) {
    return res.status(400).json({
      error: err.message,
    });
  }
}

// POST /api/questions/bulk
export async function bulkCreateQuestions(req, res) {
  try {
    const { questions } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        error: 'A non-empty questions list is required.',
      });
    }

    const groupedQuestions = {};

    for (const question of questions) {
      const { competencyId } = question;
      if (!questionModels[competencyId]) continue;

      if (!groupedQuestions[competencyId]) {
        groupedQuestions[competencyId] = [];
      }
      groupedQuestions[competencyId].push(question);
    }

    let totalInserted = 0;

    for (const [competencyId, subjectQuestions] of Object.entries(groupedQuestions)) {
      const QuestionModel = questionModels[competencyId];
      const created = await QuestionModel.insertMany(subjectQuestions, {
        ordered: false,
      });
      totalInserted += created.length;
    }

    return res.status(201).json({
      inserted: totalInserted,
    });
  } catch (err) {
    return res.status(400).json({
      error: err.message,
    });
  }
}
