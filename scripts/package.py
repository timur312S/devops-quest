"""Create local source/build and infrastructure archives; never deploy to AWS."""

import fnmatch
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'output' / 'releases'
EXCLUDED_DIRS = {
    '.git', '.aws', '.ssh', 'node_modules', '.cache', '.terraform',
    'qa', 'labs', 'workspaces', '__pycache__', '.pytest_cache', '.venv',
}
EXCLUDED_NAMES = [
    '.env*', '*.local', '*.log', '*.zip', '*.tfstate*', '*.tfplan', '*.plan',
    '*.tfvars', '*.tfvars.json', '*backend*.hcl', '*.pem', '*.key',
    'credentials', '.DS_Store', 'override.tf', 'override.tf.json',
    '*_override.tf', '*_override.tf.json', '*.tflock',
]
SECRET_PATTERN = re.compile(
    rb'(?:AKIA|ASIA)[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'
)


def allowed(path):
    relative = path.relative_to(ROOT)
    if relative.parts[:2] == ('output', 'releases'):
        return False
    if not path.is_file() or path.is_symlink():
        return False
    if any(part in EXCLUDED_DIRS for part in relative.parts):
        return False
    if path.name.endswith('.example'):
        return True
    return not any(fnmatch.fnmatch(path.name, rule) for rule in EXCLUDED_NAMES)


def infrastructure(path):
    relative = path.relative_to(ROOT)
    return (
        relative.parts[0] in {'infra', '.github', 'docs', 'practice'}
        or relative.as_posix() in {
            'Dockerfile', 'compose.yaml', 'Makefile', 'README.md', 'LICENSE', 'LICENSE-CONTENT.md',
            '.gitignore', '.dockerignore', '.gitattributes', '.terraform-version',
            '.nvmrc', '.npmrc', 'package.json', 'package-lock.json',
            'scripts/check-infrastructure.mjs', 'scripts/deploy.mjs', 'scripts/deployment.mjs',
            'scripts/serve.mjs', 'scripts/speech-api.mjs', 'scripts/setup-speech.mjs',
            'scripts/version.mjs', 'scripts/package.py',
        }
    )


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def git_snapshot():
    try:
        commit = subprocess.check_output(
            ['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True
        ).strip()
        dirty = bool(subprocess.check_output(
            ['git', 'status', '--porcelain'], cwd=ROOT, text=True
        ).strip())
        return {'commit': commit, 'working_tree_dirty': dirty}
    except (OSError, subprocess.CalledProcessError):
        return {'commit': None, 'working_tree_dirty': None}


def write_archive(target, selected, snapshot, infrastructure_only):
    payload = {}
    for path in selected:
        content = path.read_bytes()
        if SECRET_PATTERN.search(content):
            raise ValueError(f'Potential credential in {path.relative_to(ROOT)}')
        payload[path.relative_to(ROOT).as_posix()] = content
    payload['SOURCE_SNAPSHOT.json'] = (json.dumps(
        snapshot, ensure_ascii=False, indent=2
    ) + '\n').encode()
    payload['PACKAGE_README_RU.md'] = (
        '# DevOps Quest — локальный архив\n\n'
        + (
            'Это только инфраструктурные исходники. Для сборки/запуска приложения '
            'используй полный DevOps_Quest_Project_With_Infrastructure.zip.\n\n'
            if infrastructure_only else
            'Это исходники и готовая статическая сборка. Из корня: '
            '`node scripts/serve.mjs`, затем http://127.0.0.1:8080/.\n\n'
        )
        + 'Начни с infra/README_RU.md и docs/infrastructure-recovery.md. '
        'AWS-ресурсы этим архивом не создаются. State, реальные настройки '
        'account, credentials, progress и Git history исключены. '
        'SOURCE_SNAPSHOT.json различает source snapshot и прежнюю готовую сборку.\n'
    ).encode()
    manifest = ''.join(
        f'{sha256(data)}  {name}\n' for name, data in sorted(payload.items())
    ).encode()
    payload['MANIFEST.sha256'] = manifest
    temporary = target.with_suffix('.zip.tmp')
    try:
        with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for name, data in sorted(payload.items()):
                info = zipfile.ZipInfo('devops-quest/' + name, date_time=(2026, 12, 10, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED
                info.external_attr = (0o100755 if name in {'start-local.command', 'verify-infrastructure.command'} else 0o100644) << 16
                archive.writestr(info, data)
        with zipfile.ZipFile(temporary) as archive:
            if archive.testzip() is not None:
                raise ValueError('ZIP CRC verification failed')
            for name, expected in payload.items():
                if sha256(archive.read('devops-quest/' + name)) != sha256(expected):
                    raise ValueError(f'Archive content mismatch: {name}')
        temporary.replace(target)
    finally:
        temporary.unlink(missing_ok=True)
    return {
        'filename': target.name, 'files': len(payload), 'bytes': target.stat().st_size,
        'sha256': sha256(target.read_bytes()), 'crc_verified': True,
        'all_file_hashes_verified': True,
    }


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = sorted(path for path in ROOT.rglob('*') if allowed(path))
    required = [
        'dist/index.html', 'dist/version.json', 'src/course.json', 'src/vocabulary.json',
        'scripts/deployment.mjs',
        'infra/README_RU.md', 'docs/verification.md', 'package-lock.json',
        '.github/workflows/ci.yml', 'infra/bootstrap/.terraform.lock.hcl',
        'infra/environments/dev/.terraform.lock.hcl',
    ]
    for relative in required:
        if ROOT / relative not in files:
            raise ValueError(f'Missing required file: {relative}')
    html = (ROOT / 'dist/index.html').read_text()
    for asset in re.findall(r'(?:src|href)="(/assets/[^\"]+)"', html):
        if not (ROOT / 'dist' / asset.lstrip('/')).is_file():
            raise ValueError(f'Missing build asset: {asset}')
    snapshot = {
        'source': git_snapshot(),
        'included_static_build': json.loads((ROOT / 'dist/version.json').read_text()),
        'note': 'Existing reviewed static build; packaging does not rebuild it.',
    }
    packages = [
        write_archive(OUT / 'DevOps_Quest_Project_With_Infrastructure.zip', files, snapshot, False),
        write_archive(OUT / 'DevOps_Quest_Infrastructure.zip',
                      [path for path in files if infrastructure(path)], snapshot, True),
    ]
    report = {
        'snapshot': snapshot, 'archives': packages,
        'excluded_directories': sorted(EXCLUDED_DIRS),
        'excluded_filename_patterns': EXCLUDED_NAMES,
        'secret_scan': 'Known AWS access-key IDs and private-key headers; not a universal secret detector.',
        'deployment_performed': False,
        'verification_status': 'See project/docs/verification.md; package integrity is not deployment verification.',
    }
    (OUT / 'Infrastructure_Package_Report.json').write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + '\n'
    )
    (OUT / 'SHA256SUMS.txt').write_text(''.join(
        f'{package["sha256"]}  {package["filename"]}\n' for package in packages
    ))
    print(json.dumps({'archives': packages, 'deployment_performed': False}, indent=2))


if __name__ == '__main__':
    main()
