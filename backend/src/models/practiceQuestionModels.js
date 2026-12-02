import DatabaseQuestion from './DatabaseQuestion.js'
import CybersecurityQuestion from './CybersecurityQuestion.js'
import OperatingSystemQuestion from './operatingSystemQuestion.js'
import ComputerNetworksQuestion from './ComputerNetworksQuestion.js'
import WebDevelopmentQuestion from './WebDevelopmentQuestion.js'
import ProblemSolvingQuestion from './ProblemSolvingQuestion.js'
import ProgrammingQuestion from './ProgrammingQuestion.js'
import SoftwareEngineeringQuestion from './SoftwareEngineeringQuestion.js'
import AiMlQuestion from './AiMlQuestion.js'
import DsaQuestion from './DsaQuestion.js'

export const questionModels = {
  databases: DatabaseQuestion,
  'cyber-security': CybersecurityQuestion,
  'operating-systems': OperatingSystemQuestion,
  'computer-networks': ComputerNetworksQuestion,
  'web-development': WebDevelopmentQuestion,
  'problem-solving-analytical-skills': ProblemSolvingQuestion,
  'programming-cpp-java-python': ProgrammingQuestion,
  'software-engineering': SoftwareEngineeringQuestion,
  'ai-machine-learning-data-analytics': AiMlQuestion,
  'data-structures-algorithms': DsaQuestion,
}
