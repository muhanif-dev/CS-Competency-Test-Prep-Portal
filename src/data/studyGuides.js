export const syllabus = {
  edition: 'HEC NSCT 2026 competency areas',
  url: 'https://nsct.hec.gov.pk/Area%20of%20Competencies%20-%20National%20Skill%20Competency%20Test.pdf',
  checkedOn: '2026-12-02',
  currentFramework: 'https://www.hec.gov.pk/english/HECAnnouncements/Documents/NSCT/NSCT%202027%20-%20%20Framework%2C%20Design%20and%20Specification.pdf',
}

export const studyGuides = {
  databases: {
    focus: 'Start with keys, relational models and SQL joins. Then practise normalization and transactions. For each SQL query, sketch the resulting rows before running it so you can spot duplicate rows and missing matches.',
    example: 'Suppose an Enrolments table stores StudentID, CourseID and StudentName with a combined key of StudentID and CourseID. StudentName depends on StudentID alone. Move it to a Students table and join on StudentID to avoid updating a name in several enrolment rows.',
    questions: [
      {
        prompt: 'Which join retains every row in Students, even when no Enrolments row matches?',
        options: ['INNER JOIN', 'LEFT JOIN from Students', 'CROSS JOIN', 'JOIN followed by DISTINCT'],
        answer: 1,
        explanation: 'A left join keeps rows from its left table and uses NULL for columns from an unmatched right row. An inner join would discard the unmatched student.',
      },
      {
        prompt: 'Which transaction property requires all steps of a bank transfer to succeed together?',
        options: ['Consistency', 'Isolation', 'Durability', 'Atomicity'],
        answer: 3,
        explanation: 'Atomicity means the transaction commits as a unit or its changes are rolled back. Durability concerns changes after a successful commit.',
      },
    ],
  },
  'cyber-security': {
    focus: 'Review confidentiality, integrity and availability, then match controls to each goal. Practise telling authentication from authorization and deciding which evidence belongs in a monitoring or incident-response workflow.',
    example: 'If a shared file has changed unexpectedly, compare its current hash against a trusted baseline. A difference indicates that the contents changed. Audit logs can help establish when the file was accessed and by which account.',
    questions: [
      {
        prompt: 'Which security property does a comparison with a trusted checksum help verify?',
        options: ['Availability', 'Integrity', 'Confidentiality', 'Authorization'],
        answer: 1,
        explanation: 'Integrity is about detecting unexpected changes. A checksum does not hide file contents or determine who may access them.',
      },
      {
        prompt: 'What does the principle of least privilege require?',
        options: ['Use one shared account', 'Grant admin rights to every employee', 'Grant only the access needed for the task', 'Disable access logging'],
        answer: 2,
        explanation: 'Least privilege limits permissions to the tasks a user or service needs to perform. It reduces the impact of mistakes or misuse.',
      },
    ],
  },
  'operating-systems': {
    focus: 'Review process states and CPU scheduling before moving to threads, synchronization, memory and file systems. Draw small timelines for scheduling problems and label every state change.',
    example: 'A process blocked while reading from disk cannot use the CPU. When the read finishes it becomes ready, then waits for the scheduler to select it. Ready and running are different states even if they occur close together.',
    questions: [
      {
        prompt: 'What happens when a running process uses its full time slice in round-robin scheduling?',
        options: ['It usually returns to the ready queue', 'It is always terminated', 'It moves to blocked state to wait for disk', 'It keeps the CPU until it exits'],
        answer: 0,
        explanation: 'With other runnable work, the scheduler preempts the process and returns it to the ready queue so another process can run.',
      },
      {
        prompt: 'What event occurs when a valid virtual page is accessed before it is resident in memory?',
        options: ['A context switch is forbidden', 'A page fault', 'A deadlock', 'A successful TLB hit'],
        answer: 1,
        explanation: 'The processor raises a page fault. The operating system loads or maps the page as needed and then resumes the instruction.',
      },
    ],
  },
  'computer-networks': {
    focus: 'Trace a request from an application through transport, routing and the local link. Review TCP and UDP, DNS, addressing and cloud service models. Identify which network layer is responsible before choosing an answer.',
    example: 'A browser may look up the IP address for a hostname with DNS, then establish a connection with the server. Name resolution and delivering a stream of bytes are separate jobs handled by different protocols.',
    questions: [
      {
        prompt: 'Which service resolves a domain name to its IP address?',
        options: ['DHCP', 'ICMP', 'DNS', 'ARP'],
        answer: 2,
        explanation: 'DNS resolves domain names using records such as A and AAAA. DHCP assigns network configuration and ARP resolves local IPv4 addresses to link-layer addresses.',
      },
      {
        prompt: 'Which transport protocol provides an ordered, reliable byte stream?',
        options: ['TCP', 'UDP', 'IP', 'Ethernet'],
        answer: 0,
        explanation: 'TCP uses sequence numbers, acknowledgements and retransmission to deliver an ordered stream. UDP does not supply those guarantees by itself.',
      },
    ],
  },
  'web-development': {
    focus: 'Review semantic HTML, responsive CSS and JavaScript before studying HTTP, APIs and backend validation. Follow a form submission from the browser to the server and back.',
    example: 'Client-side validation can immediately tell a user that a required field is empty. Validate it on the server as well, because a request can reach the server without going through the browser form.',
    questions: [
      {
        prompt: 'Which HTTP method is defined for retrieving a resource without requesting a change to server state?',
        options: ['POST', 'PATCH', 'DELETE', 'GET'],
        answer: 3,
        explanation: 'GET is a safe HTTP method intended to retrieve a representation. Creating or changing a record should use a method whose semantics permit that change.',
      },
      {
        prompt: 'What is the main purpose of a CSS media query in responsive design?',
        options: ['Apply styles under conditions such as viewport width', 'Store form data on a server', 'Download a database schema', 'Encrypt browser requests'],
        answer: 0,
        explanation: 'Media queries let a browser apply styles when conditions such as width, orientation or motion preference are met.',
      },
    ],
  },
  'problem-solving-analytical-skills': {
    focus: 'Translate word problems into inputs, outputs and constraints before calculating. Practise percentages, patterns and logical implications. Check what assumptions are required to reach each conclusion.',
    example: 'If 3 identical machines make 12 items in one hour at a constant rate, each makes 4 per hour. Five machines make 20 per hour under the same assumptions. Reducing a problem to a unit rate makes the scaling step clear.',
    questions: [
      {
        prompt: 'A score increases from 40 to 50. By what percentage did the score increase?',
        options: ['10%', '20%', '25%', '50%'],
        answer: 2,
        explanation: 'The increase is 10 and the starting score is 40. Divide 10 by 40 to get 0.25, or 25%.',
      },
      {
        prompt: 'All submitted applications have an ID. This application has no ID. What follows?',
        options: ['It was submitted', 'It was not submitted', 'All applications were rejected', 'It must have been approved'],
        answer: 1,
        explanation: 'Having an ID is a necessary condition of submission in the premise. An application without an ID therefore cannot be submitted.',
      },
    ],
  },
  'programming-cpp-java-python': {
    focus: 'Trace control flow, variables, functions and collections in small programs. Review object-oriented concepts and exceptions, then compare how C++, Java and Python represent references and mutable values.',
    example: 'In Python, after writing b = a for a list, both names refer to the same list. Appending through b also changes what a sees. Trace the object and its references separately from the variable names.',
    questions: [
      {
        prompt: 'How many times does a Python for-loop over range(2, 6) run?',
        options: ['3', '4', '5', '6'],
        answer: 1,
        explanation: 'The start is included and the stop is excluded, so the loop visits 2, 3, 4 and 5.',
      },
      {
        prompt: 'Which object-oriented concept lets a subclass supply a different implementation of an inherited method?',
        options: ['Method overriding', 'Method overloading', 'Exception handling', 'Constructor chaining'],
        answer: 0,
        explanation: 'Overriding supplies a new implementation for an inherited method. Overloading defines methods with the same name and different parameter lists in languages that support it.',
      },
    ],
  },
  'software-engineering': {
    focus: 'Review requirements, design, implementation, testing and maintenance as parts of one software lifecycle. Practise identifying the level of testing and the quality attribute described by a scenario.',
    example: 'A requirement to reset a password describes behavior. A requirement that the reset screen respond within two seconds describes a performance constraint. Both can be checked, but they need different acceptance criteria.',
    questions: [
      {
        prompt: 'Which test level checks whether separately developed modules communicate correctly?',
        options: ['Unit testing', 'Integration testing', 'Individual code formatting', 'Static typing'],
        answer: 1,
        explanation: 'Integration tests exercise interactions between components. Unit tests usually isolate a smaller unit such as a function or class.',
      },
      {
        prompt: 'What is the purpose of regression testing after a change?',
        options: ['Confirm existing behavior still works', 'Replace all requirements', 'Eliminate version history', 'Remove the need for acceptance tests'],
        answer: 0,
        explanation: 'Regression tests catch breakage in behavior that worked before the change. They complement tests for the new feature.',
      },
    ],
  },
  'ai-machine-learning-data-analytics': {
    focus: 'Practise choosing a supervised or unsupervised method for a task. Review preprocessing, train and test splits, evaluation metrics and data leakage before moving to deeper models.',
    example: 'If you scale features using the mean of the entire dataset before a train/test split, the training pipeline uses statistics from the test set. Split first and fit the scaler using training data only.',
    questions: [
      {
        prompt: 'Which task is an example of supervised learning?',
        options: ['Grouping unlabeled customers', 'Predicting house prices from past sales with known prices', 'Sorting values alphabetically', 'Removing duplicate rows'],
        answer: 1,
        explanation: 'The known sale price is the target label. A model learns from labeled examples and predicts the target for new houses.',
      },
      {
        prompt: 'What should the final test set be used for?',
        options: ['Training the model every epoch', 'Choosing hyperparameters repeatedly', 'Estimating performance on unseen data after decisions are made', 'Calculating preprocessing statistics for the training set'],
        answer: 2,
        explanation: 'The test set stays separate from model selection and training so its performance measurement reflects behavior on unseen data.',
      },
    ],
  },
  'data-structures-algorithms': {
    focus: 'Match arrays, lists, stacks, queues, trees and graphs to the operations a problem requires. Trace an algorithm on a small example before estimating its time and space complexity.',
    example: 'Binary search discards half of a sorted search interval at each step. With 16 elements, repeatedly halving the range quickly reaches one position. The same approach cannot safely discard half of an unsorted array.',
    questions: [
      {
        prompt: 'What is the worst-case running time of binary search on a sorted array?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        answer: 1,
        explanation: 'Each comparison halves the remaining interval, so the number of comparisons grows logarithmically with the number of elements.',
      },
      {
        prompt: 'Which data structure should track the next node to visit in breadth-first search?',
        options: ['Stack', 'Priority queue ordered by degree', 'First-in, first-out queue', 'Sorted array of node names'],
        answer: 2,
        explanation: 'A first-in, first-out queue visits newly discovered nodes in the order they were reached, so breadth-first search explores one distance layer at a time.',
      },
    ],
  },
}
