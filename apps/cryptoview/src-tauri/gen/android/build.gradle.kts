buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath("com.android.tools.build:gradle:9.5.2")
        classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.10")
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

// Les bibliothèques Tauri vivent dans le registre Cargo, partagé par toutes les apps :
// leur build va dans le dossier de CET projet pour ne pas se marcher dessus.
subprojects {
    if (name.startsWith("tauri")) {
        layout.buildDirectory.set(rootProject.layout.buildDirectory.dir("libs/$name"))
    }
}

tasks.register("clean").configure {
    delete("build")
}

