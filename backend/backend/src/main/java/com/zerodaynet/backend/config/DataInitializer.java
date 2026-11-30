package com.zerodaynet.backend.config;

import com.zerodaynet.backend.entity.*;
import com.zerodaynet.backend.repository.VulnerabilityPatternRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final VulnerabilityPatternRepository patternRepository;

    public DataInitializer(VulnerabilityPatternRepository patternRepository) {
        this.patternRepository = patternRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (patternRepository.count() > 0) {
            return;
        }

        List<VulnerabilityPatternEntity> patterns = new ArrayList<>();
        patterns.add(sqlInjectionPattern());
        patterns.add(plaintextHttpPattern());
        patterns.add(portScanningPattern());
        patternRepository.saveAll(patterns);
    }

    private VulnerabilityPatternEntity sqlInjectionPattern() {
        VulnerabilityPatternEntity p = basePattern(
                "python-sqlite-sql-injection",
                "문자열 결합으로 인한 SQL 인젝션 (로그인 우회)",
                "CWE-89",
                "CWE-89",
                Severity.CRITICAL,
                "Python",
                "SQL Injection",
                null,
                null,
                null,
                List.of("sqli", "sqlite", "prepared", "login"),
                "2026-11-29T12:00:00Z",
                "외부 입력 문자열을 f-string으로 SQL 쿼리문에 직접 이어 붙였습니다.",
                "인증 조건식이 참으로 평가되어 권한 우회나 데이터 유출이 발생할 수 있습니다.",
                "파라미터 바인딩(?)을 사용해 입력값을 실행 코드가 아닌 리터럴 데이터로 전달합니다.",
                "' OR '1'='1",
                "쿼리 구조와 사용자 입력을 분리하면 따옴표나 논리 연산자가 SQL 문법으로 해석되지 않습니다."
        );

        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 1,
                "query = f\"SELECT id, email, role FROM users WHERE email = '{email}'\"",
                "vuln",
                "사용자 입력 email이 따옴표 안에 그대로 결합되어 SQL 구문 구조를 바꿀 수 있습니다."));
        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 2,
                "return cur.execute(query).fetchall()",
                null,
                null));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 1,
                "query = \"SELECT id, email, role FROM users WHERE email = ?\"",
                "patch",
                "입력값이 들어갈 자리를 플레이스홀더(?)로 고정합니다."));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 2,
                "return cur.execute(query, (email,)).fetchall()",
                "patch",
                "튜플 인자로 값을 바인딩하여 SQL 문법 해석과 분리합니다."));

        VulnerabilityLabEntity lab = new VulnerabilityLabEntity();
        lab.setPrerequisites("Python 3.10 이상 (내장 sqlite3 사용)");
        lab.setPatchVerification("파라미터 바인딩 적용 후 동일 페이로드를 입력했을 때 빈 결과([])가 나오면 방어 성공입니다.");
        lab.addFile(labFile(0, "vuln_login.py", """
                import sqlite3

                conn = sqlite3.connect(":memory:")
                cur = conn.cursor()
                cur.execute("CREATE TABLE users (id INTEGER, email TEXT, role TEXT)")
                cur.execute("INSERT INTO users VALUES (1, 'admin@zerodaynet.local', 'ADMIN')")

                payload = input("이메일 입력: ")
                query = f"SELECT id, email, role FROM users WHERE email = '{payload}'"
                print(cur.execute(query).fetchall())"""));
        lab.addStep(labStep(1, "실습 스크립트 저장",
                "vuln_login.py 파일을 로컬 폴더에 생성합니다.",
                "vuln_login.py 생성 완료",
                "파일 경로와 확장자가 .py인지 확인합니다."));
        lab.addStep(labStep(2, "공격 입력 실행",
                "python vuln_login.py 실행 후 ' OR '1'='1 입력",
                "[(1, 'admin@zerodaynet.local', 'ADMIN')]",
                "인증 없이 관리자 레코드가 조회되는지 확인합니다."));
        p.setLab(lab);
        return p;
    }

    private VulnerabilityPatternEntity plaintextHttpPattern() {
        VulnerabilityPatternEntity p = basePattern(
                "plaintext-http-network-sniffing",
                "암호화되지 않은 평문 전송으로 인한 네트워크 스니핑 (자격 증명 노출)",
                "CWE-319",
                "CWE-319",
                Severity.HIGH,
                "Python",
                "Network Sniffing",
                "HTTP / TCP",
                80,
                "동일 세그먼트 패킷 캡처 및 평문 페이로드 파싱",
                List.of("sniffing", "cleartext", "http", "tls", "packet"),
                "2026-11-30T04:29:00Z",
                "로그인 토큰이나 비밀번호를 TLS 암호화 없이 평문 HTTP(포트 80)로 전송했습니다.",
                "동일 네트워크 구간에서 패킷을 캡처하는 스니퍼가 세션 쿠키나 계정 정보를 평문으로 수집할 수 있습니다.",
                "HTTPS(TLS 1.2/1.3)를 강제하고 HSTS를 적용하여 전송 계층에서 페이로드를 암호화합니다.",
                "POST /login HTTP/1.1 -> payload: user=admin&password=SecretPassword123!",
                "전송 구간이 TLS로 암호화되면 중간 패킷 캡처에 성공하더라도 자격 증명을 평문으로 해독할 수 없습니다."
        );

        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 1,
                "url = f\"http://{host}:80/api/login\"",
                "vuln",
                "암호화 계층이 없는 평문 HTTP URL로 인증 요청을 보냅니다."));
        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 2,
                "resp = requests.post(url, data={\"user\": username, \"password\": password})",
                "vuln",
                "비밀번호가 네트워크 인터페이스 상의 패킷 페이로드에 그대로 노출됩니다."));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 1,
                "url = f\"https://{host}/api/login\"",
                "patch",
                "HTTPS 스킴을 사용하여 TLS 암호화 채널을 수립합니다."));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 2,
                "resp = requests.post(url, data={\"user\": username, \"password\": password}, timeout=10, verify=True)",
                "patch",
                "서버 인증서 검증(verify=True)을 활성화하여 중간자 공격(MITM)과 평문 스니핑을 차단합니다."));

        VulnerabilityLabEntity lab = new VulnerabilityLabEntity();
        lab.setPrerequisites("Python 3.10 이상, 루프백/로컬 테스트 환경");
        lab.setPatchVerification("HTTPS(TLS) 엔드포인트로 전환하고 평문 HTTP 전송을 차단하면 패킷 캡처 시 본문이 암호화되어 평문 토큰이 노출되지 않습니다.");
        lab.addFile(labFile(0, "sniff_demo.py", """
                import http.server
                import socketserver
                import threading
                import urllib.request

                captured_packets = []

                class PlainLoginHandler(http.server.BaseHTTPRequestHandler):
                    def do_POST(self):
                        length = int(self.headers.get("Content-Length", 0))
                        body = self.rfile.read(length).decode("utf-8", errors="replace")
                        captured_packets.append({"path": self.path, "raw_body": body})
                        self.send_response(200)
                        self.end_headers()
                        self.wfile.write(b"OK")

                    def log_message(self, format, *args):
                        return

                with socketserver.TCPServer(("127.0.0.1", 18080), PlainLoginHandler) as httpd:
                    t = threading.Thread(target=httpd.handle_request, daemon=True)
                    t.start()
                    req = urllib.request.Request(
                        "http://127.0.0.1:18080/login",
                        data=b"user=operator&token=tok_987654321",
                        method="POST",
                    )
                    urllib.request.urlopen(req)
                    t.join(timeout=2)

                print("캡처된 평문 데이터:", captured_packets)"""));
        lab.addStep(labStep(1, "로컬 스니핑 시뮬레이션 파일 생성",
                "sniff_demo.py 파일을 작성합니다.",
                "sniff_demo.py 생성 완료",
                "포트 18080이 로컬 루프백(127.0.0.1)에만 바인딩되는지 확인합니다."));
        lab.addStep(labStep(2, "평문 전송 캡처 테스트",
                "python sniff_demo.py 명령으로 스크립트를 실행합니다.",
                "캡처된 평문 데이터: [{'path': '/login', 'raw_body': 'user=operator&token=tok_987654321'}]",
                "암호화되지 않은 본문에서 토큰 값이 그대로 출력되는지 확인합니다."));
        p.setLab(lab);
        return p;
    }

    private VulnerabilityPatternEntity portScanningPattern() {
        VulnerabilityPatternEntity p = basePattern(
                "unrestricted-interface-port-scanning",
                "전체 네트워크 인터페이스 바인딩 및 배너 노출로 인한 포트 스캔 취약점",
                "CWE-200",
                "CWE-200",
                Severity.MEDIUM,
                "Python",
                "Port Scanning",
                "TCP",
                6379,
                "TCP SYN/Connect 스캔 및 서비스 배너 그래빙을 통한 공격 표면 식별",
                List.of("port-scan", "recon", "firewall", "binding", "banner"),
                "2026-11-30T04:31:00Z",
                "내부 전용 관리 포트나 데이터 저장소 소켓을 모든 외부 인터페이스(0.0.0.0)에 바인딩하고 상세 버전 배너를 응답했습니다.",
                "외부 포트 스캐너가 열린 포트 상태와 소프트웨어 버전 정보를 식별하여 후속 침투 대상(공격 표면)으로 악용할 수 있습니다.",
                "불필요한 외부 리스닝을 루프백(127.0.0.1)이나 내부망 인터페이스로 제한하고, 방화벽 인바운드 정책과 배너 최소화를 적용합니다.",
                "TCP SYN/Connect 프로브 수신 -> 열린 포트(OPEN) 응답 및 서비스 버전 문자열 반환",
                "내부 서비스를 127.0.0.1에만 바인딩하고 방화벽에서 허용된 IP 대역 외의 연결을 차단하면 외부 스캔에 포트가 노출되지 않습니다."
        );

        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 1,
                "server.bind((\"0.0.0.0\", 6379))",
                "vuln",
                "모든 네트워크 인터페이스(0.0.0.0)에서 외부 연결을 수락하여 외부 포트 스캔에 그대로 노출됩니다."));
        p.addCodeLine(codeLine(CodeVariant.VULNERABLE, 2,
                "conn.sendall(b\"InternalService v1.4.2-debug Ready\\r\\n\")",
                "vuln",
                "연결 직후 내부 서비스명과 상세 버전 정보를 배너로 반환해 공격 표면을 드러냅니다."));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 1,
                "server.bind((\"127.0.0.1\", 6379))",
                "patch",
                "로컬 루프백(127.0.0.1)으로 바인딩을 제한하여 외부 네트워크 인터페이스의 포트 응답을 차단합니다."));
        p.addCodeLine(codeLine(CodeVariant.PATCHED, 2,
                "conn.sendall(b\"OK\\r\\n\")",
                "patch",
                "불필요한 소프트웨어 버전 및 디버그 배너 정보를 제거해 서비스 식별을 어렵게 만듭니다."));

        VulnerabilityLabEntity lab = new VulnerabilityLabEntity();
        lab.setPrerequisites("Python 3.10 이상 (내장 socket 모듈 사용)");
        lab.setPatchVerification("운영 환경에서 `ss -lntup` 또는 방화벽 규칙을 점검하여 불필요한 포트가 0.0.0.0으로 열려 있지 않고 CLOSED/FILTERED 상태로 표시되면 방어 성공입니다.");
        lab.addFile(labFile(0, "port_exposure_check.py", """
                import socket
                import threading

                def mock_internal_service(bind_ip: str, port: int):
                    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                        s.bind((bind_ip, port))
                        s.listen(1)
                        conn, _ = s.accept()
                        with conn:
                            conn.sendall(b"InternalService v1.4.2-debug Ready\\r\\n")

                t = threading.Thread(target=mock_internal_service, args=("127.0.0.1", 16379), daemon=True)
                t.start()

                for port in [16378, 16379, 16380]:
                    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
                        probe.settimeout(0.3)
                        result = probe.connect_ex(("127.0.0.1", port))
                        if result == 0:
                            banner = probe.recv(1024).decode("utf-8", errors="replace").strip()
                            print(f"[OPEN] 포트 {port} 노출됨 -> 배너: {banner}")
                        else:
                            print(f"[CLOSED/FILTERED] 포트 {port}")"""));
        lab.addStep(labStep(1, "포트 노출 점검 스크립트 저장",
                "port_exposure_check.py 파일을 로컬에 생성합니다.",
                "port_exposure_check.py 생성 완료",
                "테스트 대상 포트가 로컬 루프백(127.0.0.1)의 임시 포트(16378~16380)인지 확인합니다."));
        lab.addStep(labStep(2, "로컬 포트 상태 및 배너 확인",
                "python port_exposure_check.py 실행",
                "[OPEN] 포트 16379 노출됨 -> 배너: InternalService v1.4.2-debug Ready",
                "열린 포트와 상세 버전 배너가 탐지되는 과정을 확인합니다."));
        p.setLab(lab);
        return p;
    }

    private VulnerabilityPatternEntity basePattern(
            String slug, String title, String cveId, String cweId, Severity severity,
            String language, String category, String protocol, Integer targetPort,
            String attackVector, List<String> tags, String updatedAtUtc,
            String summaryCause, String summaryEffect, String summaryDefense,
            String attackExample, String defensePoint
    ) {
        VulnerabilityPatternEntity p = new VulnerabilityPatternEntity();
        p.setSlug(slug);
        p.setTitle(title);
        p.setCveId(cveId);
        p.setCweId(cweId);
        p.setSeverity(severity);
        p.setLanguage(language);
        p.setCategory(category);
        p.setProtocol(protocol);
        p.setTargetPort(targetPort);
        p.setAttackVector(attackVector);
        p.setTags(new ArrayList<>(tags));
        p.setUpdatedAtUtc(Instant.parse(updatedAtUtc));
        p.setSummaryCause(summaryCause);
        p.setSummaryEffect(summaryEffect);
        p.setSummaryDefense(summaryDefense);
        p.setAttackExample(attackExample);
        p.setDefensePoint(defensePoint);
        return p;
    }

    private CodeLineEntity codeLine(CodeVariant variant, int lineNumber, String codeText, String highlight, String note) {
        CodeLineEntity line = new CodeLineEntity();
        line.setVariant(variant);
        line.setLineNumber(lineNumber);
        line.setCodeText(codeText);
        line.setHighlight(highlight);
        line.setNote(note);
        return line;
    }

    private LabFileEntity labFile(int sortOrder, String filename, String content) {
        LabFileEntity file = new LabFileEntity();
        file.setSortOrder(sortOrder);
        file.setFilename(filename);
        file.setContent(content);
        return file;
    }

    private LabStepEntity labStep(int stepNumber, String title, String commandOrAction, String expectedOutput, String checkPoint) {
        LabStepEntity step = new LabStepEntity();
        step.setStepNumber(stepNumber);
        step.setTitle(title);
        step.setCommandOrAction(commandOrAction);
        step.setExpectedOutput(expectedOutput);
        step.setCheckPoint(checkPoint);
        return step;
    }
}
