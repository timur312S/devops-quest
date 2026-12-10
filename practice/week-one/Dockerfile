FROM ubuntu:24.04
RUN apt-get update \
    && apt-get install -y --no-install-recommends bash coreutils grep procps \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --uid 10001 --create-home learner
COPY --chmod=0555 init.sh check.sh worker.sh smoke.sh /opt/quest/
COPY README_RU.md /opt/quest/README_RU.md
USER 10001:10001
WORKDIR /work
ENTRYPOINT ["bash", "/opt/quest/init.sh"]
