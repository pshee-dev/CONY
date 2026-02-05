pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        // =========================================================
        // 1. 공통 환경 설정 (CONY-BE 폴더가 변경되었을 때만 실행)
        // =========================================================
        stage('Prepare Backend') {
            when {
                changeset "CONY-BE/**"
            }
            steps {
                dir('CONY-BE') { 
                    script {
                        echo "🚀 Backend 변경 감지! 환경 설정 시작..."

                        // Firebase 키 파일 주입
                        // Jenkins에 저장된 파일을 꺼내서 실제 소스 코드 경로로 복사
                        withCredentials([file(credentialsId: 'FIREBASE_KEY_FILE', variable: 'FIREBASE_KEY_PATH')]) {
                            // manage 서버의 리소스 폴더로 복사
                            sh "cp \$FIREBASE_KEY_PATH ./manage/src/main/resources/firebase-service-account.json"
                            
                            // 권한 부여
                            sh "chmod 644 ./manage/src/main/resources/firebase-service-account.json"
                            
                            echo "🔑 Firebase Key file injected successfully."
                        }

                        // Jenkins Credential에서 값 가져오기
                        withCredentials([
                            string(credentialsId: 'SPRING_DATASOURCE_URL', variable: 'SPRING_DATASOURCE_URL'),
                            string(credentialsId: 'SPRING_DATASOURCE_USERNAME', variable: 'SPRING_DATASOURCE_USERNAME'),
                            string(credentialsId: 'SPRING_DATASOURCE_PASSWORD', variable: 'SPRING_DATASOURCE_PASSWORD'),
                            string(credentialsId: 'REDIS_HOST', variable: 'REDIS_HOST'),
                            string(credentialsId: 'REDIS_PORT', variable: 'REDIS_PORT'),
                            string(credentialsId: 'AWS_ACCESS_KEY', variable: 'AWS_ACCESS_KEY'),
                            string(credentialsId: 'AWS_SECRET_KEY', variable: 'AWS_SECRET_KEY'),
                            string(credentialsId: 'S3_BUCKET_NAME', variable: 'S3_BUCKET_NAME'),
                            string(credentialsId: 'OCR_API_URL', variable: 'OCR_API_URL'),
                            string(credentialsId: 'GOOGLE_CLIENT_ID', variable: 'GOOGLE_CLIENT_ID'),
                            string(credentialsId: 'GOOGLE_CLIENT_SECRET', variable: 'GOOGLE_CLIENT_SECRET'),
                            string(credentialsId: 'KAKAO_CLIENT_ID', variable: 'KAKAO_CLIENT_ID'),
                            string(credentialsId: 'KAKAO_CLIENT_SECRET', variable: 'KAKAO_CLIENT_SECRET'),
                            string(credentialsId: 'KAKAO_PAY_ADMIN_KEY', variable: 'KAKAO_PAY_ADMIN_KEY'),
                            string(credentialsId: 'KAKAO_PAY_CID', variable: 'KAKAO_PAY_CID'),
                            string(credentialsId: 'GMS_API_KEY', variable: 'GMS_API_KEY'),
                            string(credentialsId: 'GMS_MODEL', variable: 'GMS_MODEL'),
                            string(credentialsId: 'PAYMENT_SERVICE_URL', variable: 'PAYMENT_SERVICE_URL'),
                            string(credentialsId: 'EMBEDDING_MODEL', variable: 'EMBEDDING_MODEL'),
                            string(credentialsId: 'RUN_EMBEDDING_INTEGRATION', variable: 'RUN_EMBEDDING_INTEGRATION'),
                            string(credentialsId: 'INTERNAL_API_KEY', variable: 'INTERNAL_API_KEY'),
                            string(credentialsId: 'GF_SECURITY_ADMIN_PASSWORD', variable: 'GF_SECURITY_ADMIN_PASSWORD'),
                        ]) {

                            // .env 파일 생성
                            sh """
                                echo "SPRING_DATASOURCE_URL=${SPRING_DATASOURCE_URL}" > .env
                                echo "SPRING_DATASOURCE_USERNAME=${SPRING_DATASOURCE_USERNAME}" >> .env
                                echo "SPRING_DATASOURCE_PASSWORD=${SPRING_DATASOURCE_PASSWORD}" >> .env
                                echo "REDIS_HOST=${REDIS_HOST}" >> .env
                                echo "REDIS_PORT=${REDIS_PORT}" >> .env
                                echo "AWS_ACCESS_KEY=${AWS_ACCESS_KEY}" >> .env
                                echo "AWS_SECRET_KEY=${AWS_SECRET_KEY}" >> .env
                                echo "S3_BUCKET_NAME=${S3_BUCKET_NAME}" >> .env
                                echo "OCR_API_URL=${OCR_API_URL}" >> .env
                                echo "GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}" >> .env
                                echo "GOOGLE_CLIENT_SECRET=${GOOGLE_CLIENT_SECRET}" >> .env
                                echo "KAKAO_CLIENT_ID=${KAKAO_CLIENT_ID}" >> .env
                                echo "KAKAO_CLIENT_SECRET=${KAKAO_CLIENT_SECRET}" >> .env
                                echo "KAKAO_PAY_ADMIN_KEY=${KAKAO_PAY_ADMIN_KEY}" >> .env
                                echo "KAKAO_PAY_CID=${KAKAO_PAY_CID}" >> .env
                                echo "GMS_API_KEY=${GMS_API_KEY}" >> .env
                                echo "GMS_MODEL=${GMS_MODEL}" >> .env
                                echo "PAYMENT_SERVICE_URL=${PAYMENT_SERVICE_URL}" >> .env
                                echo "EMBEDDING_MODEL=${EMBEDDING_MODEL}" >> .env
                                echo "RUN_EMBEDDING_INTEGRATION=${RUN_EMBEDDING_INTEGRATION}" >> .env
                                echo "INTERNAL_API_KEY=${INTERNAL_API_KEY}" >> .env
                                echo "GF_SECURITY_ADMIN_PASSWORD=${GF_SECURITY_ADMIN_PASSWORD}" >> .env
                            """
                        }
                    }
                }
            }
        }

        // =========================================================
        // 2. 서비스별 조건부 배포 (병렬 실행)
        // =========================================================
        stage('Deploy Services') {
            parallel {
                // Payment 서비스
                stage('Deploy Payment') {
                    when {
                        changeset "CONY-BE/payment/**"
                    }
                    steps {
                        dir('CONY-BE') {
                            echo "💰 Payment Service 변경 감지! 빌드 및 배포 시작..."
                            sh 'docker compose up -d --build payment'
                        }
                    }
                }
                
                // Manage 서비스
                stage('Deploy Manage') {
                    when {
                        changeset "CONY-BE/manage/**"
                    }
                    steps {
                        dir('CONY-BE') {
                            echo "🛠 Manage Service 변경 감지! 빌드 및 배포 시작..."
                            sh 'docker compose up -d --build manage'
                        }
                    }
                }

                // AI 서비스
                stage('Deploy AI') {
                    when {
                        changeset "CONY-BE/ai/**"
                    }
                    steps {
                        dir('CONY-BE') {
                            echo "🤖 AI Service 변경 감지! 빌드 및 배포 시작..."
                            sh 'docker compose up -d --build ai'
                        }
                    }
                }
            }
        }
        
        // =========================================================
        // 3. 공통 작업 (이미지 정리)
        // =========================================================
        stage('Clean up Image') {
             steps {
                script {
                    // 사용하지 않는 댕글링 이미지(Dangling images) 삭제
                    sh 'docker image prune -f'
                }
             }
        }
    }

    post {
        always {
            // BE 폴더에 들어가서 .env 삭제
            dir('CONY-BE') { 
                script {
                    sh "rm -f .env"
                    echo "🧹 Backend .env file deleted."
                }
            }
        }
        success {
            echo "🎉 모든 배포가 성공적으로 완료되었습니다!"
        }
        failure {
            echo "💥 배포 중 오류가 발생했습니다."
        }
    }
}