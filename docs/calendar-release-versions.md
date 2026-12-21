# 학사달력 배포 버전

개별 Preview는 `TE1.4 · W8 · RT1.1 · UE1.2 · TC1.0`, 통합 Preview는 `R1.2.0-rc.1 | TE1.4 · W8 · RT1.1 · UE1.2 · TC1.4`처럼 표시한다. 운영에서는 `-rc.1`을 뺀다. Vercel의 Git 배포 제목에는 이 세트와 변경 범위를 붙인다. 에디터 화면의 버전 세트는 빌드가 생성하며, 클릭하면 전체 SHA와 소스 지문을 확인할 수 있다.

- TE는 템플릿 에디터, W는 인쇄 Worker, RT는 공통 런타임, UE는 사용자 편집기, TC는 테마 크리에이터다. 공통 소스를 사용하는 구성요소의 소스 범위는 겹칠 수 있다.
- 버전이 확인된 구성요소의 소스 커밋에서 `node --input-type=module -e "import {calendarBuildVersions} from './scripts/calendar-build-versions.mjs'; console.log(JSON.stringify(await calendarBuildVersions(process.cwd()),null,2))"`를 실행해 지문을 확인한다. `calendar-release.json`의 `components`에 해당 키와 `version`, `commit`, `fingerprint`를 기록한다. 번호가 아직 등록되지 않았거나 소스가 달라진 Preview에서는 `RT@<지문 앞 8자리>` 형식으로 표시한다.
- 통합할 때 `integration`에 `version`, `candidate`(1부터 시작), `components`(다섯 구성요소의 승인 버전과 전체 커밋 SHA, W 외에는 전체 지문도 포함), `requiredCommits`(이번에 병합하기로 한 각 작업의 검증 커밋 SHA)를 기록한다. 새 운영 릴리스에는 새 R을 부여하고, 같은 후보를 고쳐 다시 빌드할 때는 후보 번호를 올린다.
- 실제 빌드, 승인 세트, 구성요소 커밋의 소스 지문이 같아야 한다. 각 구성요소와 필수 변경 커밋은 빌드의 Git 이력에 있어야 한다. 내용이 같은 체리픽을 승인할 경우 통합 이력에 남은 커밋을 검증해 기록한다. Worker 커밋은 별도 인쇄 서비스의 릴리스 참조와 대조한다. 템플릿 에디터 운영 빌드의 인쇄 API 배포 환경 및 파이프라인 버전 확인도 함께 적용된다.
- 검증 완료 후 별도 운영 배포 승인을 받고, 승인한 후보의 빌드 커밋과 구성요소 세트를 배포 기록에 남긴다. 버전 규칙 도입 커밋에서는 운영 릴리스 번호나 검증 대상 커밋을 미리 부여하지 않는다.

빌드 소스 범위는 `scripts/calendar-build-versions.mjs`에 있다. 공유 렌더링 모듈이나 테마 경로가 이동·추가될 때 범위도 같이 갱신한다.

## 일정 분석 연결 배포 검사
TE의 Preview/Production 빌드는 실제 일정 프록시의 환경별 주소 검증 및 14개월 요청·인증·오류 대응 회귀 테스트와 인쇄 API 호환성 회귀 테스트를 실행한다. Preview 브랜치에 UE 연결이 없으면 빌드 중단. UE를 먼저 배포한 뒤 TE를 배포한다. 실제 파일과 저장·재열기 검증은 별도이며 기존 게시본은 수정하지 않는다.
