export interface CodeLine {
  line: number;
  code: string;
  highlight?: "vuln" | "patch";
  note?: string;
}

export interface LabFile {
  filename: string;
  content: string;
}

export interface LabStep {
  stepNumber: number;
  title: string;
  commandOrAction: string;
  expectedOutput: string;
  checkPoint: string;
}

export interface VulnerabilityLab {
  prerequisites: string;
  workspaceFiles: LabFile[];
  steps: LabStep[];
  patchVerification: string;
}

export interface VulnerabilityPattern {
  slug: string;
  title: string;
  cveId: string;
  cweId: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  language: string;
  category: string;
  protocol?: string;
  targetPort?: number;
  attackVector?: string;
  tags: string[];
  updatedAtUtc: string;
  summaryCause: string;
  summaryEffect: string;
  summaryDefense: string;
  attackExample: string;
  defensePoint: string;
  vulnerableLines: CodeLine[];
  patchedLines: CodeLine[];
  lab?: VulnerabilityLab;
}

export const VULNERABILITY_PATTERNS: VulnerabilityPattern[] = [
  {
    slug: "python-sqlite-sql-injection",
    title: "문자열 결합으로 인한 SQL 인젝션 (로그인 우회)",
    cveId: "CWE-89",
    cweId: "CWE-89",
    severity: "CRITICAL",
    language: "Python",
    category: "SQL Injection",
    tags: ["sqli", "sqlite", "prepared", "login"],
    updatedAtUtc: "2026-11-29T12:00:00Z",
    summaryCause: "외부 입력 문자열을 f-string으로 SQL 쿼리문에 직접 이어 붙였습니다.",
    summaryEffect: "인증 조건식이 참으로 평가되어 권한 우회나 데이터 유출이 발생할 수 있습니다.",
    summaryDefense: "파라미터 바인딩(?)을 사용해 입력값을 실행 코드가 아닌 리터럴 데이터로 전달합니다.",
    attackExample: "' OR '1'='1",
    defensePoint: "쿼리 구조와 사용자 입력을 분리하면 따옴표나 논리 연산자가 SQL 문법으로 해석되지 않습니다.",
    vulnerableLines: [
      {
        line: 1,
        code: `query = f"SELECT id, email, role FROM users WHERE email = '{email}'"`,
        highlight: "vuln",
        note: "사용자 입력 email이 따옴표 안에 그대로 결합되어 SQL 구문 구조를 바꿀 수 있습니다.",
      },
      {
        line: 2,
        code: `return cur.execute(query).fetchall()`,
      },
    ],
    patchedLines: [
      {
        line: 1,
        code: `query = "SELECT id, email, role FROM users WHERE email = ?"`,
        highlight: "patch",
        note: "입력값이 들어갈 자리를 플레이스홀더(?)로 고정합니다.",
      },
      {
        line: 2,
        code: `return cur.execute(query, (email,)).fetchall()`,
        highlight: "patch",
        note: "튜플 인자로 값을 바인딩하여 SQL 문법 해석과 분리합니다.",
      },
    ],
    lab: {
      prerequisites: "Python 3.10 이상 (내장 sqlite3 사용)",
      workspaceFiles: [
        {
          filename: "vuln_login.py",
          content: `import sqlite3\n\nconn = sqlite3.connect(":memory:")\ncur = conn.cursor()\ncur.execute("CREATE TABLE users (id INTEGER, email TEXT, role TEXT)")\ncur.execute("INSERT INTO users VALUES (1, 'admin@zerodaynet.local', 'ADMIN')")\n\npayload = input("이메일 입력: ")\nquery = f"SELECT id, email, role FROM users WHERE email = '{payload}'"\nprint(cur.execute(query).fetchall())`,
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "실습 스크립트 저장",
          commandOrAction: "vuln_login.py 파일을 로컬 폴더에 생성합니다.",
          expectedOutput: "vuln_login.py 생성 완료",
          checkPoint: "파일 경로와 확장자가 .py인지 확인합니다.",
        },
        {
          stepNumber: 2,
          title: "공격 입력 실행",
          commandOrAction: "python vuln_login.py 실행 후 ' OR '1'='1 입력",
          expectedOutput: "[(1, 'admin@zerodaynet.local', 'ADMIN')]",
          checkPoint: "인증 없이 관리자 레코드가 조회되는지 확인합니다.",
        },
      ],
      patchVerification: "파라미터 바인딩 적용 후 동일 페이로드를 입력했을 때 빈 결과([])가 나오면 방어 성공입니다.",
    },
  },
  {
    slug: "plaintext-http-network-sniffing",
    title: "암호화되지 않은 평문 전송으로 인한 네트워크 스니핑 (자격 증명 노출)",
    cveId: "CWE-319",
    cweId: "CWE-319",
    severity: "HIGH",
    language: "Python",
    category: "Network Sniffing",
    protocol: "HTTP / TCP",
    targetPort: 80,
    attackVector: "동일 세그먼트 패킷 캡처 및 평문 페이로드 파싱",
    tags: ["sniffing", "cleartext", "http", "tls", "packet"],
    updatedAtUtc: "2026-11-30T04:29:00Z",
    summaryCause: "로그인 토큰이나 비밀번호를 TLS 암호화 없이 평문 HTTP(포트 80)로 전송했습니다.",
    summaryEffect: "동일 네트워크 구간에서 패킷을 캡처하는 스니퍼가 세션 쿠키나 계정 정보를 평문으로 수집할 수 있습니다.",
    summaryDefense: "HTTPS(TLS 1.2/1.3)를 강제하고 HSTS를 적용하여 전송 계층에서 페이로드를 암호화합니다.",
    attackExample: "POST /login HTTP/1.1 -> payload: user=admin&password=SecretPassword123!",
    defensePoint: "전송 구간이 TLS로 암호화되면 중간 패킷 캡처에 성공하더라도 자격 증명을 평문으로 해독할 수 없습니다.",
    vulnerableLines: [
      {
        line: 1,
        code: `url = f"http://{host}:80/api/login"`,
        highlight: "vuln",
        note: "암호화 계층이 없는 평문 HTTP URL로 인증 요청을 보냅니다.",
      },
      {
        line: 2,
        code: `resp = requests.post(url, data={"user": username, "password": password})`,
        highlight: "vuln",
        note: "비밀번호가 네트워크 인터페이스 상의 패킷 페이로드에 그대로 노출됩니다.",
      },
    ],
    patchedLines: [
      {
        line: 1,
        code: `url = f"https://{host}/api/login"`,
        highlight: "patch",
        note: "HTTPS 스킴을 사용하여 TLS 암호화 채널을 수립합니다.",
      },
      {
        line: 2,
        code: `resp = requests.post(url, data={"user": username, "password": password}, timeout=10, verify=True)`,
        highlight: "patch",
        note: "서버 인증서 검증(verify=True)을 활성화하여 중간자 공격(MITM)과 평문 스니핑을 차단합니다.",
      },
    ],
    lab: {
      prerequisites: "Python 3.10 이상, 루프백/로컬 테스트 환경",
      workspaceFiles: [
        {
          filename: "sniff_demo.py",
          content: `import http.server\nimport socketserver\nimport threading\nimport urllib.request\n\ncaptured_packets = []\n\nclass PlainLoginHandler(http.server.BaseHTTPRequestHandler):\n    def do_POST(self):\n        length = int(self.headers.get("Content-Length", 0))\n        body = self.rfile.read(length).decode("utf-8", errors="replace")\n        captured_packets.append({"path": self.path, "raw_body": body})\n        self.send_response(200)\n        self.end_headers()\n        self.wfile.write(b"OK")\n\n    def log_message(self, format, *args):\n        return\n\nwith socketserver.TCPServer(("127.0.0.1", 18080), PlainLoginHandler) as httpd:\n    t = threading.Thread(target=httpd.handle_request, daemon=True)\n    t.start()\n    req = urllib.request.Request(\n        "http://127.0.0.1:18080/login",\n        data=b"user=operator&token=tok_987654321",\n        method="POST",\n    )\n    urllib.request.urlopen(req)\n    t.join(timeout=2)\n\nprint("캡처된 평문 데이터:", captured_packets)`,
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "로컬 스니핑 시뮬레이션 파일 생성",
          commandOrAction: "sniff_demo.py 파일을 작성합니다.",
          expectedOutput: "sniff_demo.py 생성 완료",
          checkPoint: "포트 18080이 로컬 루프백(127.0.0.1)에만 바인딩되는지 확인합니다.",
        },
        {
          stepNumber: 2,
          title: "평문 전송 캡처 테스트",
          commandOrAction: "python sniff_demo.py 명령으로 스크립트를 실행합니다.",
          expectedOutput: "캡처된 평문 데이터: [{'path': '/login', 'raw_body': 'user=operator&token=tok_987654321'}]",
          checkPoint: "암호화되지 않은 본문에서 토큰 값이 그대로 출력되는지 확인합니다.",
        },
      ],
      patchVerification: "HTTPS(TLS) 엔드포인트로 전환하고 평문 HTTP 전송을 차단하면 패킷 캡처 시 본문이 암호화되어 평문 토큰이 노출되지 않습니다.",
    },
  },
  {
    slug: "unrestricted-interface-port-scanning",
    title: "전체 네트워크 인터페이스 바인딩 및 배너 노출로 인한 포트 스캔 취약점",
    cveId: "CWE-200",
    cweId: "CWE-200",
    severity: "MEDIUM",
    language: "Python",
    category: "Port Scanning",
    protocol: "TCP",
    targetPort: 6379,
    attackVector: "TCP SYN/Connect 스캔 및 서비스 배너 그래빙을 통한 공격 표면 식별",
    tags: ["port-scan", "recon", "firewall", "binding", "banner"],
    updatedAtUtc: "2026-11-30T04:31:00Z",
    summaryCause: "내부 전용 관리 포트나 데이터 저장소 소켓을 모든 외부 인터페이스(0.0.0.0)에 바인딩하고 상세 버전 배너를 응답했습니다.",
    summaryEffect: "외부 포트 스캐너가 열린 포트 상태와 소프트웨어 버전 정보를 식별하여 후속 침투 대상(공격 표면)으로 악용할 수 있습니다.",
    summaryDefense: "불필요한 외부 리스닝을 루프백(127.0.0.1)이나 내부망 인터페이스로 제한하고, 방화벽 인바운드 정책과 배너 최소화를 적용합니다.",
    attackExample: "TCP SYN/Connect 프로브 수신 -> 열린 포트(OPEN) 응답 및 서비스 버전 문자열 반환",
    defensePoint: "내부 서비스를 127.0.0.1에만 바인딩하고 방화벽에서 허용된 IP 대역 외의 연결을 차단하면 외부 스캔에 포트가 노출되지 않습니다.",
    vulnerableLines: [
      {
        line: 1,
        code: `server.bind(("0.0.0.0", 6379))`,
        highlight: "vuln",
        note: "모든 네트워크 인터페이스(0.0.0.0)에서 외부 연결을 수락하여 외부 포트 스캔에 그대로 노출됩니다.",
      },
      {
        line: 2,
        code: `conn.sendall(b"InternalService v1.4.2-debug Ready\\r\\n")`,
        highlight: "vuln",
        note: "연결 직후 내부 서비스명과 상세 버전 정보를 배너로 반환해 공격 표면을 드러냅니다.",
      },
    ],
    patchedLines: [
      {
        line: 1,
        code: `server.bind(("127.0.0.1", 6379))`,
        highlight: "patch",
        note: "로컬 루프백(127.0.0.1)으로 바인딩을 제한하여 외부 네트워크 인터페이스의 포트 응답을 차단합니다.",
      },
      {
        line: 2,
        code: `conn.sendall(b"OK\\r\\n")`,
        highlight: "patch",
        note: "불필요한 소프트웨어 버전 및 디버그 배너 정보를 제거해 서비스 식별을 어렵게 만듭니다.",
      },
    ],
    lab: {
      prerequisites: "Python 3.10 이상 (내장 socket 모듈 사용)",
      workspaceFiles: [
        {
          filename: "port_exposure_check.py",
          content: `import socket\nimport threading\n\ndef mock_internal_service(bind_ip: str, port: int):\n    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:\n        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)\n        s.bind((bind_ip, port))\n        s.listen(1)\n        conn, _ = s.accept()\n        with conn:\n            conn.sendall(b"InternalService v1.4.2-debug Ready\\r\\n")\n\nt = threading.Thread(target=mock_internal_service, args=("127.0.0.1", 16379), daemon=True)\nt.start()\n\nfor port in [16378, 16379, 16380]:\n    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:\n        probe.settimeout(0.3)\n        result = probe.connect_ex(("127.0.0.1", port))\n        if result == 0:\n            banner = probe.recv(1024).decode("utf-8", errors="replace").strip()\n            print(f"[OPEN] 포트 {port} 노출됨 -> 배너: {banner}")\n        else:\n            print(f"[CLOSED/FILTERED] 포트 {port}")`,
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: "포트 노출 점검 스크립트 저장",
          commandOrAction: "port_exposure_check.py 파일을 로컬에 생성합니다.",
          expectedOutput: "port_exposure_check.py 생성 완료",
          checkPoint: "테스트 대상 포트가 로컬 루프백(127.0.0.1)의 임시 포트(16378~16380)인지 확인합니다.",
        },
        {
          stepNumber: 2,
          title: "로컬 포트 상태 및 배너 확인",
          commandOrAction: "python port_exposure_check.py 실행",
          expectedOutput: "[OPEN] 포트 16379 노출됨 -> 배너: InternalService v1.4.2-debug Ready",
          checkPoint: "열린 포트와 상세 버전 배너가 탐지되는 과정을 확인합니다.",
        },
      ],
      patchVerification: "운영 환경에서 `ss -lntup` 또는 방화벽 규칙을 점검하여 불필요한 포트가 0.0.0.0으로 열려 있지 않고 CLOSED/FILTERED 상태로 표시되면 방어 성공입니다.",
    },
  },
];