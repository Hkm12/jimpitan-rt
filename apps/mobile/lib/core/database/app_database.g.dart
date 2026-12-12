// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'app_database.dart';

// ignore_for_file: type=lint
class $MetaSyncTable extends MetaSync
    with TableInfo<$MetaSyncTable, MetaSyncData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $MetaSyncTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _kunciMeta = const VerificationMeta('kunci');
  @override
  late final GeneratedColumn<String> kunci = GeneratedColumn<String>(
    'kunci',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _nilaiMeta = const VerificationMeta('nilai');
  @override
  late final GeneratedColumn<String> nilai = GeneratedColumn<String>(
    'nilai',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [kunci, nilai];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'meta_sync';
  @override
  VerificationContext validateIntegrity(
    Insertable<MetaSyncData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('kunci')) {
      context.handle(
        _kunciMeta,
        kunci.isAcceptableOrUnknown(data['kunci']!, _kunciMeta),
      );
    } else if (isInserting) {
      context.missing(_kunciMeta);
    }
    if (data.containsKey('nilai')) {
      context.handle(
        _nilaiMeta,
        nilai.isAcceptableOrUnknown(data['nilai']!, _nilaiMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {kunci};
  @override
  MetaSyncData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return MetaSyncData(
      kunci: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}kunci'],
      )!,
      nilai: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nilai'],
      ),
    );
  }

  @override
  $MetaSyncTable createAlias(String alias) {
    return $MetaSyncTable(attachedDatabase, alias);
  }
}

class MetaSyncData extends DataClass implements Insertable<MetaSyncData> {
  final String kunci;
  final String? nilai;
  const MetaSyncData({required this.kunci, this.nilai});
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['kunci'] = Variable<String>(kunci);
    if (!nullToAbsent || nilai != null) {
      map['nilai'] = Variable<String>(nilai);
    }
    return map;
  }

  MetaSyncCompanion toCompanion(bool nullToAbsent) {
    return MetaSyncCompanion(
      kunci: Value(kunci),
      nilai: nilai == null && nullToAbsent
          ? const Value.absent()
          : Value(nilai),
    );
  }

  factory MetaSyncData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return MetaSyncData(
      kunci: serializer.fromJson<String>(json['kunci']),
      nilai: serializer.fromJson<String?>(json['nilai']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'kunci': serializer.toJson<String>(kunci),
      'nilai': serializer.toJson<String?>(nilai),
    };
  }

  MetaSyncData copyWith({
    String? kunci,
    Value<String?> nilai = const Value.absent(),
  }) => MetaSyncData(
    kunci: kunci ?? this.kunci,
    nilai: nilai.present ? nilai.value : this.nilai,
  );
  MetaSyncData copyWithCompanion(MetaSyncCompanion data) {
    return MetaSyncData(
      kunci: data.kunci.present ? data.kunci.value : this.kunci,
      nilai: data.nilai.present ? data.nilai.value : this.nilai,
    );
  }

  @override
  String toString() {
    return (StringBuffer('MetaSyncData(')
          ..write('kunci: $kunci, ')
          ..write('nilai: $nilai')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(kunci, nilai);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaSyncData &&
          other.kunci == this.kunci &&
          other.nilai == this.nilai);
}

class MetaSyncCompanion extends UpdateCompanion<MetaSyncData> {
  final Value<String> kunci;
  final Value<String?> nilai;
  final Value<int> rowid;
  const MetaSyncCompanion({
    this.kunci = const Value.absent(),
    this.nilai = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  MetaSyncCompanion.insert({
    required String kunci,
    this.nilai = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : kunci = Value(kunci);
  static Insertable<MetaSyncData> custom({
    Expression<String>? kunci,
    Expression<String>? nilai,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (kunci != null) 'kunci': kunci,
      if (nilai != null) 'nilai': nilai,
      if (rowid != null) 'rowid': rowid,
    });
  }

  MetaSyncCompanion copyWith({
    Value<String>? kunci,
    Value<String?>? nilai,
    Value<int>? rowid,
  }) {
    return MetaSyncCompanion(
      kunci: kunci ?? this.kunci,
      nilai: nilai ?? this.nilai,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (kunci.present) {
      map['kunci'] = Variable<String>(kunci.value);
    }
    if (nilai.present) {
      map['nilai'] = Variable<String>(nilai.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('MetaSyncCompanion(')
          ..write('kunci: $kunci, ')
          ..write('nilai: $nilai, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $ZonaLokalTable extends ZonaLokal
    with TableInfo<$ZonaLokalTable, ZonaLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ZonaLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _namaMeta = const VerificationMeta('nama');
  @override
  late final GeneratedColumn<String> nama = GeneratedColumn<String>(
    'nama',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _urutanMeta = const VerificationMeta('urutan');
  @override
  late final GeneratedColumn<int> urutan = GeneratedColumn<int>(
    'urutan',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [id, nama, urutan];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'zona_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<ZonaLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('nama')) {
      context.handle(
        _namaMeta,
        nama.isAcceptableOrUnknown(data['nama']!, _namaMeta),
      );
    } else if (isInserting) {
      context.missing(_namaMeta);
    }
    if (data.containsKey('urutan')) {
      context.handle(
        _urutanMeta,
        urutan.isAcceptableOrUnknown(data['urutan']!, _urutanMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  ZonaLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return ZonaLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      nama: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nama'],
      )!,
      urutan: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}urutan'],
      ),
    );
  }

  @override
  $ZonaLokalTable createAlias(String alias) {
    return $ZonaLokalTable(attachedDatabase, alias);
  }
}

class ZonaLokalData extends DataClass implements Insertable<ZonaLokalData> {
  final String id;
  final String nama;
  final int? urutan;
  const ZonaLokalData({required this.id, required this.nama, this.urutan});
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['nama'] = Variable<String>(nama);
    if (!nullToAbsent || urutan != null) {
      map['urutan'] = Variable<int>(urutan);
    }
    return map;
  }

  ZonaLokalCompanion toCompanion(bool nullToAbsent) {
    return ZonaLokalCompanion(
      id: Value(id),
      nama: Value(nama),
      urutan: urutan == null && nullToAbsent
          ? const Value.absent()
          : Value(urutan),
    );
  }

  factory ZonaLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return ZonaLokalData(
      id: serializer.fromJson<String>(json['id']),
      nama: serializer.fromJson<String>(json['nama']),
      urutan: serializer.fromJson<int?>(json['urutan']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'nama': serializer.toJson<String>(nama),
      'urutan': serializer.toJson<int?>(urutan),
    };
  }

  ZonaLokalData copyWith({
    String? id,
    String? nama,
    Value<int?> urutan = const Value.absent(),
  }) => ZonaLokalData(
    id: id ?? this.id,
    nama: nama ?? this.nama,
    urutan: urutan.present ? urutan.value : this.urutan,
  );
  ZonaLokalData copyWithCompanion(ZonaLokalCompanion data) {
    return ZonaLokalData(
      id: data.id.present ? data.id.value : this.id,
      nama: data.nama.present ? data.nama.value : this.nama,
      urutan: data.urutan.present ? data.urutan.value : this.urutan,
    );
  }

  @override
  String toString() {
    return (StringBuffer('ZonaLokalData(')
          ..write('id: $id, ')
          ..write('nama: $nama, ')
          ..write('urutan: $urutan')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(id, nama, urutan);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ZonaLokalData &&
          other.id == this.id &&
          other.nama == this.nama &&
          other.urutan == this.urutan);
}

class ZonaLokalCompanion extends UpdateCompanion<ZonaLokalData> {
  final Value<String> id;
  final Value<String> nama;
  final Value<int?> urutan;
  final Value<int> rowid;
  const ZonaLokalCompanion({
    this.id = const Value.absent(),
    this.nama = const Value.absent(),
    this.urutan = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ZonaLokalCompanion.insert({
    required String id,
    required String nama,
    this.urutan = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       nama = Value(nama);
  static Insertable<ZonaLokalData> custom({
    Expression<String>? id,
    Expression<String>? nama,
    Expression<int>? urutan,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (nama != null) 'nama': nama,
      if (urutan != null) 'urutan': urutan,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ZonaLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? nama,
    Value<int?>? urutan,
    Value<int>? rowid,
  }) {
    return ZonaLokalCompanion(
      id: id ?? this.id,
      nama: nama ?? this.nama,
      urutan: urutan ?? this.urutan,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (nama.present) {
      map['nama'] = Variable<String>(nama.value);
    }
    if (urutan.present) {
      map['urutan'] = Variable<int>(urutan.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ZonaLokalCompanion(')
          ..write('id: $id, ')
          ..write('nama: $nama, ')
          ..write('urutan: $urutan, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $RumahLokalTable extends RumahLokal
    with TableInfo<$RumahLokalTable, RumahLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $RumahLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _kodeRumahMeta = const VerificationMeta(
    'kodeRumah',
  );
  @override
  late final GeneratedColumn<String> kodeRumah = GeneratedColumn<String>(
    'kode_rumah',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _zonaIdMeta = const VerificationMeta('zonaId');
  @override
  late final GeneratedColumn<String> zonaId = GeneratedColumn<String>(
    'zona_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _alamatMeta = const VerificationMeta('alamat');
  @override
  late final GeneratedColumn<String> alamat = GeneratedColumn<String>(
    'alamat',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _nomorRumahMeta = const VerificationMeta(
    'nomorRumah',
  );
  @override
  late final GeneratedColumn<String> nomorRumah = GeneratedColumn<String>(
    'nomor_rumah',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _namaKepalaKeluargaMeta =
      const VerificationMeta('namaKepalaKeluarga');
  @override
  late final GeneratedColumn<String> namaKepalaKeluarga =
      GeneratedColumn<String>(
        'nama_kepala_keluarga',
        aliasedName,
        true,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _nominalDefaultMeta = const VerificationMeta(
    'nominalDefault',
  );
  @override
  late final GeneratedColumn<int> nominalDefault = GeneratedColumn<int>(
    'nominal_default',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _statusHunianMeta = const VerificationMeta(
    'statusHunian',
  );
  @override
  late final GeneratedColumn<String> statusHunian = GeneratedColumn<String>(
    'status_hunian',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    kodeRumah,
    zonaId,
    alamat,
    nomorRumah,
    namaKepalaKeluarga,
    nominalDefault,
    statusHunian,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'rumah_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<RumahLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('kode_rumah')) {
      context.handle(
        _kodeRumahMeta,
        kodeRumah.isAcceptableOrUnknown(data['kode_rumah']!, _kodeRumahMeta),
      );
    } else if (isInserting) {
      context.missing(_kodeRumahMeta);
    }
    if (data.containsKey('zona_id')) {
      context.handle(
        _zonaIdMeta,
        zonaId.isAcceptableOrUnknown(data['zona_id']!, _zonaIdMeta),
      );
    }
    if (data.containsKey('alamat')) {
      context.handle(
        _alamatMeta,
        alamat.isAcceptableOrUnknown(data['alamat']!, _alamatMeta),
      );
    }
    if (data.containsKey('nomor_rumah')) {
      context.handle(
        _nomorRumahMeta,
        nomorRumah.isAcceptableOrUnknown(data['nomor_rumah']!, _nomorRumahMeta),
      );
    }
    if (data.containsKey('nama_kepala_keluarga')) {
      context.handle(
        _namaKepalaKeluargaMeta,
        namaKepalaKeluarga.isAcceptableOrUnknown(
          data['nama_kepala_keluarga']!,
          _namaKepalaKeluargaMeta,
        ),
      );
    }
    if (data.containsKey('nominal_default')) {
      context.handle(
        _nominalDefaultMeta,
        nominalDefault.isAcceptableOrUnknown(
          data['nominal_default']!,
          _nominalDefaultMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_nominalDefaultMeta);
    }
    if (data.containsKey('status_hunian')) {
      context.handle(
        _statusHunianMeta,
        statusHunian.isAcceptableOrUnknown(
          data['status_hunian']!,
          _statusHunianMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_statusHunianMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  RumahLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return RumahLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      kodeRumah: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}kode_rumah'],
      )!,
      zonaId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}zona_id'],
      ),
      alamat: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}alamat'],
      ),
      nomorRumah: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nomor_rumah'],
      ),
      namaKepalaKeluarga: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}nama_kepala_keluarga'],
      ),
      nominalDefault: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}nominal_default'],
      )!,
      statusHunian: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status_hunian'],
      )!,
    );
  }

  @override
  $RumahLokalTable createAlias(String alias) {
    return $RumahLokalTable(attachedDatabase, alias);
  }
}

class RumahLokalData extends DataClass implements Insertable<RumahLokalData> {
  final String id;
  final String kodeRumah;
  final String? zonaId;
  final String? alamat;
  final String? nomorRumah;
  final String? namaKepalaKeluarga;
  final int nominalDefault;
  final String statusHunian;
  const RumahLokalData({
    required this.id,
    required this.kodeRumah,
    this.zonaId,
    this.alamat,
    this.nomorRumah,
    this.namaKepalaKeluarga,
    required this.nominalDefault,
    required this.statusHunian,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['kode_rumah'] = Variable<String>(kodeRumah);
    if (!nullToAbsent || zonaId != null) {
      map['zona_id'] = Variable<String>(zonaId);
    }
    if (!nullToAbsent || alamat != null) {
      map['alamat'] = Variable<String>(alamat);
    }
    if (!nullToAbsent || nomorRumah != null) {
      map['nomor_rumah'] = Variable<String>(nomorRumah);
    }
    if (!nullToAbsent || namaKepalaKeluarga != null) {
      map['nama_kepala_keluarga'] = Variable<String>(namaKepalaKeluarga);
    }
    map['nominal_default'] = Variable<int>(nominalDefault);
    map['status_hunian'] = Variable<String>(statusHunian);
    return map;
  }

  RumahLokalCompanion toCompanion(bool nullToAbsent) {
    return RumahLokalCompanion(
      id: Value(id),
      kodeRumah: Value(kodeRumah),
      zonaId: zonaId == null && nullToAbsent
          ? const Value.absent()
          : Value(zonaId),
      alamat: alamat == null && nullToAbsent
          ? const Value.absent()
          : Value(alamat),
      nomorRumah: nomorRumah == null && nullToAbsent
          ? const Value.absent()
          : Value(nomorRumah),
      namaKepalaKeluarga: namaKepalaKeluarga == null && nullToAbsent
          ? const Value.absent()
          : Value(namaKepalaKeluarga),
      nominalDefault: Value(nominalDefault),
      statusHunian: Value(statusHunian),
    );
  }

  factory RumahLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return RumahLokalData(
      id: serializer.fromJson<String>(json['id']),
      kodeRumah: serializer.fromJson<String>(json['kodeRumah']),
      zonaId: serializer.fromJson<String?>(json['zonaId']),
      alamat: serializer.fromJson<String?>(json['alamat']),
      nomorRumah: serializer.fromJson<String?>(json['nomorRumah']),
      namaKepalaKeluarga: serializer.fromJson<String?>(
        json['namaKepalaKeluarga'],
      ),
      nominalDefault: serializer.fromJson<int>(json['nominalDefault']),
      statusHunian: serializer.fromJson<String>(json['statusHunian']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'kodeRumah': serializer.toJson<String>(kodeRumah),
      'zonaId': serializer.toJson<String?>(zonaId),
      'alamat': serializer.toJson<String?>(alamat),
      'nomorRumah': serializer.toJson<String?>(nomorRumah),
      'namaKepalaKeluarga': serializer.toJson<String?>(namaKepalaKeluarga),
      'nominalDefault': serializer.toJson<int>(nominalDefault),
      'statusHunian': serializer.toJson<String>(statusHunian),
    };
  }

  RumahLokalData copyWith({
    String? id,
    String? kodeRumah,
    Value<String?> zonaId = const Value.absent(),
    Value<String?> alamat = const Value.absent(),
    Value<String?> nomorRumah = const Value.absent(),
    Value<String?> namaKepalaKeluarga = const Value.absent(),
    int? nominalDefault,
    String? statusHunian,
  }) => RumahLokalData(
    id: id ?? this.id,
    kodeRumah: kodeRumah ?? this.kodeRumah,
    zonaId: zonaId.present ? zonaId.value : this.zonaId,
    alamat: alamat.present ? alamat.value : this.alamat,
    nomorRumah: nomorRumah.present ? nomorRumah.value : this.nomorRumah,
    namaKepalaKeluarga: namaKepalaKeluarga.present
        ? namaKepalaKeluarga.value
        : this.namaKepalaKeluarga,
    nominalDefault: nominalDefault ?? this.nominalDefault,
    statusHunian: statusHunian ?? this.statusHunian,
  );
  RumahLokalData copyWithCompanion(RumahLokalCompanion data) {
    return RumahLokalData(
      id: data.id.present ? data.id.value : this.id,
      kodeRumah: data.kodeRumah.present ? data.kodeRumah.value : this.kodeRumah,
      zonaId: data.zonaId.present ? data.zonaId.value : this.zonaId,
      alamat: data.alamat.present ? data.alamat.value : this.alamat,
      nomorRumah: data.nomorRumah.present
          ? data.nomorRumah.value
          : this.nomorRumah,
      namaKepalaKeluarga: data.namaKepalaKeluarga.present
          ? data.namaKepalaKeluarga.value
          : this.namaKepalaKeluarga,
      nominalDefault: data.nominalDefault.present
          ? data.nominalDefault.value
          : this.nominalDefault,
      statusHunian: data.statusHunian.present
          ? data.statusHunian.value
          : this.statusHunian,
    );
  }

  @override
  String toString() {
    return (StringBuffer('RumahLokalData(')
          ..write('id: $id, ')
          ..write('kodeRumah: $kodeRumah, ')
          ..write('zonaId: $zonaId, ')
          ..write('alamat: $alamat, ')
          ..write('nomorRumah: $nomorRumah, ')
          ..write('namaKepalaKeluarga: $namaKepalaKeluarga, ')
          ..write('nominalDefault: $nominalDefault, ')
          ..write('statusHunian: $statusHunian')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    kodeRumah,
    zonaId,
    alamat,
    nomorRumah,
    namaKepalaKeluarga,
    nominalDefault,
    statusHunian,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RumahLokalData &&
          other.id == this.id &&
          other.kodeRumah == this.kodeRumah &&
          other.zonaId == this.zonaId &&
          other.alamat == this.alamat &&
          other.nomorRumah == this.nomorRumah &&
          other.namaKepalaKeluarga == this.namaKepalaKeluarga &&
          other.nominalDefault == this.nominalDefault &&
          other.statusHunian == this.statusHunian);
}

class RumahLokalCompanion extends UpdateCompanion<RumahLokalData> {
  final Value<String> id;
  final Value<String> kodeRumah;
  final Value<String?> zonaId;
  final Value<String?> alamat;
  final Value<String?> nomorRumah;
  final Value<String?> namaKepalaKeluarga;
  final Value<int> nominalDefault;
  final Value<String> statusHunian;
  final Value<int> rowid;
  const RumahLokalCompanion({
    this.id = const Value.absent(),
    this.kodeRumah = const Value.absent(),
    this.zonaId = const Value.absent(),
    this.alamat = const Value.absent(),
    this.nomorRumah = const Value.absent(),
    this.namaKepalaKeluarga = const Value.absent(),
    this.nominalDefault = const Value.absent(),
    this.statusHunian = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  RumahLokalCompanion.insert({
    required String id,
    required String kodeRumah,
    this.zonaId = const Value.absent(),
    this.alamat = const Value.absent(),
    this.nomorRumah = const Value.absent(),
    this.namaKepalaKeluarga = const Value.absent(),
    required int nominalDefault,
    required String statusHunian,
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       kodeRumah = Value(kodeRumah),
       nominalDefault = Value(nominalDefault),
       statusHunian = Value(statusHunian);
  static Insertable<RumahLokalData> custom({
    Expression<String>? id,
    Expression<String>? kodeRumah,
    Expression<String>? zonaId,
    Expression<String>? alamat,
    Expression<String>? nomorRumah,
    Expression<String>? namaKepalaKeluarga,
    Expression<int>? nominalDefault,
    Expression<String>? statusHunian,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (kodeRumah != null) 'kode_rumah': kodeRumah,
      if (zonaId != null) 'zona_id': zonaId,
      if (alamat != null) 'alamat': alamat,
      if (nomorRumah != null) 'nomor_rumah': nomorRumah,
      if (namaKepalaKeluarga != null)
        'nama_kepala_keluarga': namaKepalaKeluarga,
      if (nominalDefault != null) 'nominal_default': nominalDefault,
      if (statusHunian != null) 'status_hunian': statusHunian,
      if (rowid != null) 'rowid': rowid,
    });
  }

  RumahLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? kodeRumah,
    Value<String?>? zonaId,
    Value<String?>? alamat,
    Value<String?>? nomorRumah,
    Value<String?>? namaKepalaKeluarga,
    Value<int>? nominalDefault,
    Value<String>? statusHunian,
    Value<int>? rowid,
  }) {
    return RumahLokalCompanion(
      id: id ?? this.id,
      kodeRumah: kodeRumah ?? this.kodeRumah,
      zonaId: zonaId ?? this.zonaId,
      alamat: alamat ?? this.alamat,
      nomorRumah: nomorRumah ?? this.nomorRumah,
      namaKepalaKeluarga: namaKepalaKeluarga ?? this.namaKepalaKeluarga,
      nominalDefault: nominalDefault ?? this.nominalDefault,
      statusHunian: statusHunian ?? this.statusHunian,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (kodeRumah.present) {
      map['kode_rumah'] = Variable<String>(kodeRumah.value);
    }
    if (zonaId.present) {
      map['zona_id'] = Variable<String>(zonaId.value);
    }
    if (alamat.present) {
      map['alamat'] = Variable<String>(alamat.value);
    }
    if (nomorRumah.present) {
      map['nomor_rumah'] = Variable<String>(nomorRumah.value);
    }
    if (namaKepalaKeluarga.present) {
      map['nama_kepala_keluarga'] = Variable<String>(namaKepalaKeluarga.value);
    }
    if (nominalDefault.present) {
      map['nominal_default'] = Variable<int>(nominalDefault.value);
    }
    if (statusHunian.present) {
      map['status_hunian'] = Variable<String>(statusHunian.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('RumahLokalCompanion(')
          ..write('id: $id, ')
          ..write('kodeRumah: $kodeRumah, ')
          ..write('zonaId: $zonaId, ')
          ..write('alamat: $alamat, ')
          ..write('nomorRumah: $nomorRumah, ')
          ..write('namaKepalaKeluarga: $namaKepalaKeluarga, ')
          ..write('nominalDefault: $nominalDefault, ')
          ..write('statusHunian: $statusHunian, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $QrLokalTable extends QrLokal with TableInfo<$QrLokalTable, QrLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $QrLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _rumahIdMeta = const VerificationMeta(
    'rumahId',
  );
  @override
  late final GeneratedColumn<String> rumahId = GeneratedColumn<String>(
    'rumah_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _isiQrMeta = const VerificationMeta('isiQr');
  @override
  late final GeneratedColumn<String> isiQr = GeneratedColumn<String>(
    'isi_qr',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _aktifMeta = const VerificationMeta('aktif');
  @override
  late final GeneratedColumn<bool> aktif = GeneratedColumn<bool>(
    'aktif',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("aktif" IN (0, 1))',
    ),
    defaultValue: const Constant(true),
  );
  @override
  List<GeneratedColumn> get $columns => [id, rumahId, isiQr, aktif];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'qr_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<QrLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('rumah_id')) {
      context.handle(
        _rumahIdMeta,
        rumahId.isAcceptableOrUnknown(data['rumah_id']!, _rumahIdMeta),
      );
    } else if (isInserting) {
      context.missing(_rumahIdMeta);
    }
    if (data.containsKey('isi_qr')) {
      context.handle(
        _isiQrMeta,
        isiQr.isAcceptableOrUnknown(data['isi_qr']!, _isiQrMeta),
      );
    }
    if (data.containsKey('aktif')) {
      context.handle(
        _aktifMeta,
        aktif.isAcceptableOrUnknown(data['aktif']!, _aktifMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  QrLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return QrLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      rumahId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}rumah_id'],
      )!,
      isiQr: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}isi_qr'],
      ),
      aktif: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}aktif'],
      )!,
    );
  }

  @override
  $QrLokalTable createAlias(String alias) {
    return $QrLokalTable(attachedDatabase, alias);
  }
}

class QrLokalData extends DataClass implements Insertable<QrLokalData> {
  final String id;
  final String rumahId;
  final String? isiQr;
  final bool aktif;
  const QrLokalData({
    required this.id,
    required this.rumahId,
    this.isiQr,
    required this.aktif,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['rumah_id'] = Variable<String>(rumahId);
    if (!nullToAbsent || isiQr != null) {
      map['isi_qr'] = Variable<String>(isiQr);
    }
    map['aktif'] = Variable<bool>(aktif);
    return map;
  }

  QrLokalCompanion toCompanion(bool nullToAbsent) {
    return QrLokalCompanion(
      id: Value(id),
      rumahId: Value(rumahId),
      isiQr: isiQr == null && nullToAbsent
          ? const Value.absent()
          : Value(isiQr),
      aktif: Value(aktif),
    );
  }

  factory QrLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return QrLokalData(
      id: serializer.fromJson<String>(json['id']),
      rumahId: serializer.fromJson<String>(json['rumahId']),
      isiQr: serializer.fromJson<String?>(json['isiQr']),
      aktif: serializer.fromJson<bool>(json['aktif']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'rumahId': serializer.toJson<String>(rumahId),
      'isiQr': serializer.toJson<String?>(isiQr),
      'aktif': serializer.toJson<bool>(aktif),
    };
  }

  QrLokalData copyWith({
    String? id,
    String? rumahId,
    Value<String?> isiQr = const Value.absent(),
    bool? aktif,
  }) => QrLokalData(
    id: id ?? this.id,
    rumahId: rumahId ?? this.rumahId,
    isiQr: isiQr.present ? isiQr.value : this.isiQr,
    aktif: aktif ?? this.aktif,
  );
  QrLokalData copyWithCompanion(QrLokalCompanion data) {
    return QrLokalData(
      id: data.id.present ? data.id.value : this.id,
      rumahId: data.rumahId.present ? data.rumahId.value : this.rumahId,
      isiQr: data.isiQr.present ? data.isiQr.value : this.isiQr,
      aktif: data.aktif.present ? data.aktif.value : this.aktif,
    );
  }

  @override
  String toString() {
    return (StringBuffer('QrLokalData(')
          ..write('id: $id, ')
          ..write('rumahId: $rumahId, ')
          ..write('isiQr: $isiQr, ')
          ..write('aktif: $aktif')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(id, rumahId, isiQr, aktif);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is QrLokalData &&
          other.id == this.id &&
          other.rumahId == this.rumahId &&
          other.isiQr == this.isiQr &&
          other.aktif == this.aktif);
}

class QrLokalCompanion extends UpdateCompanion<QrLokalData> {
  final Value<String> id;
  final Value<String> rumahId;
  final Value<String?> isiQr;
  final Value<bool> aktif;
  final Value<int> rowid;
  const QrLokalCompanion({
    this.id = const Value.absent(),
    this.rumahId = const Value.absent(),
    this.isiQr = const Value.absent(),
    this.aktif = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  QrLokalCompanion.insert({
    required String id,
    required String rumahId,
    this.isiQr = const Value.absent(),
    this.aktif = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       rumahId = Value(rumahId);
  static Insertable<QrLokalData> custom({
    Expression<String>? id,
    Expression<String>? rumahId,
    Expression<String>? isiQr,
    Expression<bool>? aktif,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (rumahId != null) 'rumah_id': rumahId,
      if (isiQr != null) 'isi_qr': isiQr,
      if (aktif != null) 'aktif': aktif,
      if (rowid != null) 'rowid': rowid,
    });
  }

  QrLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? rumahId,
    Value<String?>? isiQr,
    Value<bool>? aktif,
    Value<int>? rowid,
  }) {
    return QrLokalCompanion(
      id: id ?? this.id,
      rumahId: rumahId ?? this.rumahId,
      isiQr: isiQr ?? this.isiQr,
      aktif: aktif ?? this.aktif,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (rumahId.present) {
      map['rumah_id'] = Variable<String>(rumahId.value);
    }
    if (isiQr.present) {
      map['isi_qr'] = Variable<String>(isiQr.value);
    }
    if (aktif.present) {
      map['aktif'] = Variable<bool>(aktif.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('QrLokalCompanion(')
          ..write('id: $id, ')
          ..write('rumahId: $rumahId, ')
          ..write('isiQr: $isiQr, ')
          ..write('aktif: $aktif, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $PeriodeLokalTable extends PeriodeLokal
    with TableInfo<$PeriodeLokalTable, PeriodeLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $PeriodeLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _kodeMeta = const VerificationMeta('kode');
  @override
  late final GeneratedColumn<String> kode = GeneratedColumn<String>(
    'kode',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _tanggalMulaiMeta = const VerificationMeta(
    'tanggalMulai',
  );
  @override
  late final GeneratedColumn<String> tanggalMulai = GeneratedColumn<String>(
    'tanggal_mulai',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _tanggalSelesaiMeta = const VerificationMeta(
    'tanggalSelesai',
  );
  @override
  late final GeneratedColumn<String> tanggalSelesai = GeneratedColumn<String>(
    'tanggal_selesai',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _statusMeta = const VerificationMeta('status');
  @override
  late final GeneratedColumn<String> status = GeneratedColumn<String>(
    'status',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    kode,
    tanggalMulai,
    tanggalSelesai,
    status,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'periode_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<PeriodeLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('kode')) {
      context.handle(
        _kodeMeta,
        kode.isAcceptableOrUnknown(data['kode']!, _kodeMeta),
      );
    } else if (isInserting) {
      context.missing(_kodeMeta);
    }
    if (data.containsKey('tanggal_mulai')) {
      context.handle(
        _tanggalMulaiMeta,
        tanggalMulai.isAcceptableOrUnknown(
          data['tanggal_mulai']!,
          _tanggalMulaiMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_tanggalMulaiMeta);
    }
    if (data.containsKey('tanggal_selesai')) {
      context.handle(
        _tanggalSelesaiMeta,
        tanggalSelesai.isAcceptableOrUnknown(
          data['tanggal_selesai']!,
          _tanggalSelesaiMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_tanggalSelesaiMeta);
    }
    if (data.containsKey('status')) {
      context.handle(
        _statusMeta,
        status.isAcceptableOrUnknown(data['status']!, _statusMeta),
      );
    } else if (isInserting) {
      context.missing(_statusMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  PeriodeLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PeriodeLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      kode: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}kode'],
      )!,
      tanggalMulai: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tanggal_mulai'],
      )!,
      tanggalSelesai: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tanggal_selesai'],
      )!,
      status: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status'],
      )!,
    );
  }

  @override
  $PeriodeLokalTable createAlias(String alias) {
    return $PeriodeLokalTable(attachedDatabase, alias);
  }
}

class PeriodeLokalData extends DataClass
    implements Insertable<PeriodeLokalData> {
  final String id;
  final String kode;
  final String tanggalMulai;
  final String tanggalSelesai;
  final String status;
  const PeriodeLokalData({
    required this.id,
    required this.kode,
    required this.tanggalMulai,
    required this.tanggalSelesai,
    required this.status,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['kode'] = Variable<String>(kode);
    map['tanggal_mulai'] = Variable<String>(tanggalMulai);
    map['tanggal_selesai'] = Variable<String>(tanggalSelesai);
    map['status'] = Variable<String>(status);
    return map;
  }

  PeriodeLokalCompanion toCompanion(bool nullToAbsent) {
    return PeriodeLokalCompanion(
      id: Value(id),
      kode: Value(kode),
      tanggalMulai: Value(tanggalMulai),
      tanggalSelesai: Value(tanggalSelesai),
      status: Value(status),
    );
  }

  factory PeriodeLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PeriodeLokalData(
      id: serializer.fromJson<String>(json['id']),
      kode: serializer.fromJson<String>(json['kode']),
      tanggalMulai: serializer.fromJson<String>(json['tanggalMulai']),
      tanggalSelesai: serializer.fromJson<String>(json['tanggalSelesai']),
      status: serializer.fromJson<String>(json['status']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'kode': serializer.toJson<String>(kode),
      'tanggalMulai': serializer.toJson<String>(tanggalMulai),
      'tanggalSelesai': serializer.toJson<String>(tanggalSelesai),
      'status': serializer.toJson<String>(status),
    };
  }

  PeriodeLokalData copyWith({
    String? id,
    String? kode,
    String? tanggalMulai,
    String? tanggalSelesai,
    String? status,
  }) => PeriodeLokalData(
    id: id ?? this.id,
    kode: kode ?? this.kode,
    tanggalMulai: tanggalMulai ?? this.tanggalMulai,
    tanggalSelesai: tanggalSelesai ?? this.tanggalSelesai,
    status: status ?? this.status,
  );
  PeriodeLokalData copyWithCompanion(PeriodeLokalCompanion data) {
    return PeriodeLokalData(
      id: data.id.present ? data.id.value : this.id,
      kode: data.kode.present ? data.kode.value : this.kode,
      tanggalMulai: data.tanggalMulai.present
          ? data.tanggalMulai.value
          : this.tanggalMulai,
      tanggalSelesai: data.tanggalSelesai.present
          ? data.tanggalSelesai.value
          : this.tanggalSelesai,
      status: data.status.present ? data.status.value : this.status,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PeriodeLokalData(')
          ..write('id: $id, ')
          ..write('kode: $kode, ')
          ..write('tanggalMulai: $tanggalMulai, ')
          ..write('tanggalSelesai: $tanggalSelesai, ')
          ..write('status: $status')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode =>
      Object.hash(id, kode, tanggalMulai, tanggalSelesai, status);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PeriodeLokalData &&
          other.id == this.id &&
          other.kode == this.kode &&
          other.tanggalMulai == this.tanggalMulai &&
          other.tanggalSelesai == this.tanggalSelesai &&
          other.status == this.status);
}

class PeriodeLokalCompanion extends UpdateCompanion<PeriodeLokalData> {
  final Value<String> id;
  final Value<String> kode;
  final Value<String> tanggalMulai;
  final Value<String> tanggalSelesai;
  final Value<String> status;
  final Value<int> rowid;
  const PeriodeLokalCompanion({
    this.id = const Value.absent(),
    this.kode = const Value.absent(),
    this.tanggalMulai = const Value.absent(),
    this.tanggalSelesai = const Value.absent(),
    this.status = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  PeriodeLokalCompanion.insert({
    required String id,
    required String kode,
    required String tanggalMulai,
    required String tanggalSelesai,
    required String status,
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       kode = Value(kode),
       tanggalMulai = Value(tanggalMulai),
       tanggalSelesai = Value(tanggalSelesai),
       status = Value(status);
  static Insertable<PeriodeLokalData> custom({
    Expression<String>? id,
    Expression<String>? kode,
    Expression<String>? tanggalMulai,
    Expression<String>? tanggalSelesai,
    Expression<String>? status,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (kode != null) 'kode': kode,
      if (tanggalMulai != null) 'tanggal_mulai': tanggalMulai,
      if (tanggalSelesai != null) 'tanggal_selesai': tanggalSelesai,
      if (status != null) 'status': status,
      if (rowid != null) 'rowid': rowid,
    });
  }

  PeriodeLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? kode,
    Value<String>? tanggalMulai,
    Value<String>? tanggalSelesai,
    Value<String>? status,
    Value<int>? rowid,
  }) {
    return PeriodeLokalCompanion(
      id: id ?? this.id,
      kode: kode ?? this.kode,
      tanggalMulai: tanggalMulai ?? this.tanggalMulai,
      tanggalSelesai: tanggalSelesai ?? this.tanggalSelesai,
      status: status ?? this.status,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (kode.present) {
      map['kode'] = Variable<String>(kode.value);
    }
    if (tanggalMulai.present) {
      map['tanggal_mulai'] = Variable<String>(tanggalMulai.value);
    }
    if (tanggalSelesai.present) {
      map['tanggal_selesai'] = Variable<String>(tanggalSelesai.value);
    }
    if (status.present) {
      map['status'] = Variable<String>(status.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('PeriodeLokalCompanion(')
          ..write('id: $id, ')
          ..write('kode: $kode, ')
          ..write('tanggalMulai: $tanggalMulai, ')
          ..write('tanggalSelesai: $tanggalSelesai, ')
          ..write('status: $status, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $JadwalLokalTable extends JadwalLokal
    with TableInfo<$JadwalLokalTable, JadwalLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $JadwalLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _periodeIdMeta = const VerificationMeta(
    'periodeId',
  );
  @override
  late final GeneratedColumn<String> periodeId = GeneratedColumn<String>(
    'periode_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _tanggalTugasMeta = const VerificationMeta(
    'tanggalTugas',
  );
  @override
  late final GeneratedColumn<String> tanggalTugas = GeneratedColumn<String>(
    'tanggal_tugas',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _jamMulaiMeta = const VerificationMeta(
    'jamMulai',
  );
  @override
  late final GeneratedColumn<String> jamMulai = GeneratedColumn<String>(
    'jam_mulai',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _jamSelesaiMeta = const VerificationMeta(
    'jamSelesai',
  );
  @override
  late final GeneratedColumn<String> jamSelesai = GeneratedColumn<String>(
    'jam_selesai',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _statusMeta = const VerificationMeta('status');
  @override
  late final GeneratedColumn<String> status = GeneratedColumn<String>(
    'status',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _catatanMeta = const VerificationMeta(
    'catatan',
  );
  @override
  late final GeneratedColumn<String> catatan = GeneratedColumn<String>(
    'catatan',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _zonaIdMeta = const VerificationMeta('zonaId');
  @override
  late final GeneratedColumn<String> zonaId = GeneratedColumn<String>(
    'zona_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _zonaNamaMeta = const VerificationMeta(
    'zonaNama',
  );
  @override
  late final GeneratedColumn<String> zonaNama = GeneratedColumn<String>(
    'zona_nama',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    periodeId,
    tanggalTugas,
    jamMulai,
    jamSelesai,
    status,
    catatan,
    zonaId,
    zonaNama,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'jadwal_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<JadwalLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('periode_id')) {
      context.handle(
        _periodeIdMeta,
        periodeId.isAcceptableOrUnknown(data['periode_id']!, _periodeIdMeta),
      );
    } else if (isInserting) {
      context.missing(_periodeIdMeta);
    }
    if (data.containsKey('tanggal_tugas')) {
      context.handle(
        _tanggalTugasMeta,
        tanggalTugas.isAcceptableOrUnknown(
          data['tanggal_tugas']!,
          _tanggalTugasMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_tanggalTugasMeta);
    }
    if (data.containsKey('jam_mulai')) {
      context.handle(
        _jamMulaiMeta,
        jamMulai.isAcceptableOrUnknown(data['jam_mulai']!, _jamMulaiMeta),
      );
    }
    if (data.containsKey('jam_selesai')) {
      context.handle(
        _jamSelesaiMeta,
        jamSelesai.isAcceptableOrUnknown(data['jam_selesai']!, _jamSelesaiMeta),
      );
    }
    if (data.containsKey('status')) {
      context.handle(
        _statusMeta,
        status.isAcceptableOrUnknown(data['status']!, _statusMeta),
      );
    } else if (isInserting) {
      context.missing(_statusMeta);
    }
    if (data.containsKey('catatan')) {
      context.handle(
        _catatanMeta,
        catatan.isAcceptableOrUnknown(data['catatan']!, _catatanMeta),
      );
    }
    if (data.containsKey('zona_id')) {
      context.handle(
        _zonaIdMeta,
        zonaId.isAcceptableOrUnknown(data['zona_id']!, _zonaIdMeta),
      );
    }
    if (data.containsKey('zona_nama')) {
      context.handle(
        _zonaNamaMeta,
        zonaNama.isAcceptableOrUnknown(data['zona_nama']!, _zonaNamaMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  JadwalLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return JadwalLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      periodeId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}periode_id'],
      )!,
      tanggalTugas: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tanggal_tugas'],
      )!,
      jamMulai: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jam_mulai'],
      ),
      jamSelesai: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jam_selesai'],
      ),
      status: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status'],
      )!,
      catatan: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catatan'],
      ),
      zonaId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}zona_id'],
      ),
      zonaNama: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}zona_nama'],
      ),
    );
  }

  @override
  $JadwalLokalTable createAlias(String alias) {
    return $JadwalLokalTable(attachedDatabase, alias);
  }
}

class JadwalLokalData extends DataClass implements Insertable<JadwalLokalData> {
  final String id;
  final String periodeId;
  final String tanggalTugas;
  final String? jamMulai;
  final String? jamSelesai;
  final String status;
  final String? catatan;
  final String? zonaId;
  final String? zonaNama;
  const JadwalLokalData({
    required this.id,
    required this.periodeId,
    required this.tanggalTugas,
    this.jamMulai,
    this.jamSelesai,
    required this.status,
    this.catatan,
    this.zonaId,
    this.zonaNama,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['periode_id'] = Variable<String>(periodeId);
    map['tanggal_tugas'] = Variable<String>(tanggalTugas);
    if (!nullToAbsent || jamMulai != null) {
      map['jam_mulai'] = Variable<String>(jamMulai);
    }
    if (!nullToAbsent || jamSelesai != null) {
      map['jam_selesai'] = Variable<String>(jamSelesai);
    }
    map['status'] = Variable<String>(status);
    if (!nullToAbsent || catatan != null) {
      map['catatan'] = Variable<String>(catatan);
    }
    if (!nullToAbsent || zonaId != null) {
      map['zona_id'] = Variable<String>(zonaId);
    }
    if (!nullToAbsent || zonaNama != null) {
      map['zona_nama'] = Variable<String>(zonaNama);
    }
    return map;
  }

  JadwalLokalCompanion toCompanion(bool nullToAbsent) {
    return JadwalLokalCompanion(
      id: Value(id),
      periodeId: Value(periodeId),
      tanggalTugas: Value(tanggalTugas),
      jamMulai: jamMulai == null && nullToAbsent
          ? const Value.absent()
          : Value(jamMulai),
      jamSelesai: jamSelesai == null && nullToAbsent
          ? const Value.absent()
          : Value(jamSelesai),
      status: Value(status),
      catatan: catatan == null && nullToAbsent
          ? const Value.absent()
          : Value(catatan),
      zonaId: zonaId == null && nullToAbsent
          ? const Value.absent()
          : Value(zonaId),
      zonaNama: zonaNama == null && nullToAbsent
          ? const Value.absent()
          : Value(zonaNama),
    );
  }

  factory JadwalLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return JadwalLokalData(
      id: serializer.fromJson<String>(json['id']),
      periodeId: serializer.fromJson<String>(json['periodeId']),
      tanggalTugas: serializer.fromJson<String>(json['tanggalTugas']),
      jamMulai: serializer.fromJson<String?>(json['jamMulai']),
      jamSelesai: serializer.fromJson<String?>(json['jamSelesai']),
      status: serializer.fromJson<String>(json['status']),
      catatan: serializer.fromJson<String?>(json['catatan']),
      zonaId: serializer.fromJson<String?>(json['zonaId']),
      zonaNama: serializer.fromJson<String?>(json['zonaNama']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'periodeId': serializer.toJson<String>(periodeId),
      'tanggalTugas': serializer.toJson<String>(tanggalTugas),
      'jamMulai': serializer.toJson<String?>(jamMulai),
      'jamSelesai': serializer.toJson<String?>(jamSelesai),
      'status': serializer.toJson<String>(status),
      'catatan': serializer.toJson<String?>(catatan),
      'zonaId': serializer.toJson<String?>(zonaId),
      'zonaNama': serializer.toJson<String?>(zonaNama),
    };
  }

  JadwalLokalData copyWith({
    String? id,
    String? periodeId,
    String? tanggalTugas,
    Value<String?> jamMulai = const Value.absent(),
    Value<String?> jamSelesai = const Value.absent(),
    String? status,
    Value<String?> catatan = const Value.absent(),
    Value<String?> zonaId = const Value.absent(),
    Value<String?> zonaNama = const Value.absent(),
  }) => JadwalLokalData(
    id: id ?? this.id,
    periodeId: periodeId ?? this.periodeId,
    tanggalTugas: tanggalTugas ?? this.tanggalTugas,
    jamMulai: jamMulai.present ? jamMulai.value : this.jamMulai,
    jamSelesai: jamSelesai.present ? jamSelesai.value : this.jamSelesai,
    status: status ?? this.status,
    catatan: catatan.present ? catatan.value : this.catatan,
    zonaId: zonaId.present ? zonaId.value : this.zonaId,
    zonaNama: zonaNama.present ? zonaNama.value : this.zonaNama,
  );
  JadwalLokalData copyWithCompanion(JadwalLokalCompanion data) {
    return JadwalLokalData(
      id: data.id.present ? data.id.value : this.id,
      periodeId: data.periodeId.present ? data.periodeId.value : this.periodeId,
      tanggalTugas: data.tanggalTugas.present
          ? data.tanggalTugas.value
          : this.tanggalTugas,
      jamMulai: data.jamMulai.present ? data.jamMulai.value : this.jamMulai,
      jamSelesai: data.jamSelesai.present
          ? data.jamSelesai.value
          : this.jamSelesai,
      status: data.status.present ? data.status.value : this.status,
      catatan: data.catatan.present ? data.catatan.value : this.catatan,
      zonaId: data.zonaId.present ? data.zonaId.value : this.zonaId,
      zonaNama: data.zonaNama.present ? data.zonaNama.value : this.zonaNama,
    );
  }

  @override
  String toString() {
    return (StringBuffer('JadwalLokalData(')
          ..write('id: $id, ')
          ..write('periodeId: $periodeId, ')
          ..write('tanggalTugas: $tanggalTugas, ')
          ..write('jamMulai: $jamMulai, ')
          ..write('jamSelesai: $jamSelesai, ')
          ..write('status: $status, ')
          ..write('catatan: $catatan, ')
          ..write('zonaId: $zonaId, ')
          ..write('zonaNama: $zonaNama')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    periodeId,
    tanggalTugas,
    jamMulai,
    jamSelesai,
    status,
    catatan,
    zonaId,
    zonaNama,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is JadwalLokalData &&
          other.id == this.id &&
          other.periodeId == this.periodeId &&
          other.tanggalTugas == this.tanggalTugas &&
          other.jamMulai == this.jamMulai &&
          other.jamSelesai == this.jamSelesai &&
          other.status == this.status &&
          other.catatan == this.catatan &&
          other.zonaId == this.zonaId &&
          other.zonaNama == this.zonaNama);
}

class JadwalLokalCompanion extends UpdateCompanion<JadwalLokalData> {
  final Value<String> id;
  final Value<String> periodeId;
  final Value<String> tanggalTugas;
  final Value<String?> jamMulai;
  final Value<String?> jamSelesai;
  final Value<String> status;
  final Value<String?> catatan;
  final Value<String?> zonaId;
  final Value<String?> zonaNama;
  final Value<int> rowid;
  const JadwalLokalCompanion({
    this.id = const Value.absent(),
    this.periodeId = const Value.absent(),
    this.tanggalTugas = const Value.absent(),
    this.jamMulai = const Value.absent(),
    this.jamSelesai = const Value.absent(),
    this.status = const Value.absent(),
    this.catatan = const Value.absent(),
    this.zonaId = const Value.absent(),
    this.zonaNama = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  JadwalLokalCompanion.insert({
    required String id,
    required String periodeId,
    required String tanggalTugas,
    this.jamMulai = const Value.absent(),
    this.jamSelesai = const Value.absent(),
    required String status,
    this.catatan = const Value.absent(),
    this.zonaId = const Value.absent(),
    this.zonaNama = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       periodeId = Value(periodeId),
       tanggalTugas = Value(tanggalTugas),
       status = Value(status);
  static Insertable<JadwalLokalData> custom({
    Expression<String>? id,
    Expression<String>? periodeId,
    Expression<String>? tanggalTugas,
    Expression<String>? jamMulai,
    Expression<String>? jamSelesai,
    Expression<String>? status,
    Expression<String>? catatan,
    Expression<String>? zonaId,
    Expression<String>? zonaNama,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (periodeId != null) 'periode_id': periodeId,
      if (tanggalTugas != null) 'tanggal_tugas': tanggalTugas,
      if (jamMulai != null) 'jam_mulai': jamMulai,
      if (jamSelesai != null) 'jam_selesai': jamSelesai,
      if (status != null) 'status': status,
      if (catatan != null) 'catatan': catatan,
      if (zonaId != null) 'zona_id': zonaId,
      if (zonaNama != null) 'zona_nama': zonaNama,
      if (rowid != null) 'rowid': rowid,
    });
  }

  JadwalLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? periodeId,
    Value<String>? tanggalTugas,
    Value<String?>? jamMulai,
    Value<String?>? jamSelesai,
    Value<String>? status,
    Value<String?>? catatan,
    Value<String?>? zonaId,
    Value<String?>? zonaNama,
    Value<int>? rowid,
  }) {
    return JadwalLokalCompanion(
      id: id ?? this.id,
      periodeId: periodeId ?? this.periodeId,
      tanggalTugas: tanggalTugas ?? this.tanggalTugas,
      jamMulai: jamMulai ?? this.jamMulai,
      jamSelesai: jamSelesai ?? this.jamSelesai,
      status: status ?? this.status,
      catatan: catatan ?? this.catatan,
      zonaId: zonaId ?? this.zonaId,
      zonaNama: zonaNama ?? this.zonaNama,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (periodeId.present) {
      map['periode_id'] = Variable<String>(periodeId.value);
    }
    if (tanggalTugas.present) {
      map['tanggal_tugas'] = Variable<String>(tanggalTugas.value);
    }
    if (jamMulai.present) {
      map['jam_mulai'] = Variable<String>(jamMulai.value);
    }
    if (jamSelesai.present) {
      map['jam_selesai'] = Variable<String>(jamSelesai.value);
    }
    if (status.present) {
      map['status'] = Variable<String>(status.value);
    }
    if (catatan.present) {
      map['catatan'] = Variable<String>(catatan.value);
    }
    if (zonaId.present) {
      map['zona_id'] = Variable<String>(zonaId.value);
    }
    if (zonaNama.present) {
      map['zona_nama'] = Variable<String>(zonaNama.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('JadwalLokalCompanion(')
          ..write('id: $id, ')
          ..write('periodeId: $periodeId, ')
          ..write('tanggalTugas: $tanggalTugas, ')
          ..write('jamMulai: $jamMulai, ')
          ..write('jamSelesai: $jamSelesai, ')
          ..write('status: $status, ')
          ..write('catatan: $catatan, ')
          ..write('zonaId: $zonaId, ')
          ..write('zonaNama: $zonaNama, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $TugasLokalTable extends TugasLokal
    with TableInfo<$TugasLokalTable, TugasLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $TugasLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _jadwalIdMeta = const VerificationMeta(
    'jadwalId',
  );
  @override
  late final GeneratedColumn<String> jadwalId = GeneratedColumn<String>(
    'jadwal_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _periodeIdMeta = const VerificationMeta(
    'periodeId',
  );
  @override
  late final GeneratedColumn<String> periodeId = GeneratedColumn<String>(
    'periode_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _statusMeta = const VerificationMeta('status');
  @override
  late final GeneratedColumn<String> status = GeneratedColumn<String>(
    'status',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _tanggalTugasMeta = const VerificationMeta(
    'tanggalTugas',
  );
  @override
  late final GeneratedColumn<String> tanggalTugas = GeneratedColumn<String>(
    'tanggal_tugas',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _jumlahRumahMeta = const VerificationMeta(
    'jumlahRumah',
  );
  @override
  late final GeneratedColumn<int> jumlahRumah = GeneratedColumn<int>(
    'jumlah_rumah',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _totalTercatatMeta = const VerificationMeta(
    'totalTercatat',
  );
  @override
  late final GeneratedColumn<int> totalTercatat = GeneratedColumn<int>(
    'total_tercatat',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _uangDiserahkanMeta = const VerificationMeta(
    'uangDiserahkan',
  );
  @override
  late final GeneratedColumn<int> uangDiserahkan = GeneratedColumn<int>(
    'uang_diserahkan',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _diserahkanAtMeta = const VerificationMeta(
    'diserahkanAt',
  );
  @override
  late final GeneratedColumn<DateTime> diserahkanAt = GeneratedColumn<DateTime>(
    'diserahkan_at',
    aliasedName,
    true,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _catatanPetugasMeta = const VerificationMeta(
    'catatanPetugas',
  );
  @override
  late final GeneratedColumn<String> catatanPetugas = GeneratedColumn<String>(
    'catatan_petugas',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _keputusanVerifikasiMeta =
      const VerificationMeta('keputusanVerifikasi');
  @override
  late final GeneratedColumn<String> keputusanVerifikasi =
      GeneratedColumn<String>(
        'keputusan_verifikasi',
        aliasedName,
        true,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _catatanVerifikasiMeta = const VerificationMeta(
    'catatanVerifikasi',
  );
  @override
  late final GeneratedColumn<String> catatanVerifikasi =
      GeneratedColumn<String>(
        'catatan_verifikasi',
        aliasedName,
        true,
        type: DriftSqlType.string,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _updatedAtMeta = const VerificationMeta(
    'updatedAt',
  );
  @override
  late final GeneratedColumn<DateTime> updatedAt = GeneratedColumn<DateTime>(
    'updated_at',
    aliasedName,
    true,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    jadwalId,
    periodeId,
    status,
    tanggalTugas,
    jumlahRumah,
    totalTercatat,
    uangDiserahkan,
    diserahkanAt,
    catatanPetugas,
    keputusanVerifikasi,
    catatanVerifikasi,
    updatedAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'tugas_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<TugasLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('jadwal_id')) {
      context.handle(
        _jadwalIdMeta,
        jadwalId.isAcceptableOrUnknown(data['jadwal_id']!, _jadwalIdMeta),
      );
    } else if (isInserting) {
      context.missing(_jadwalIdMeta);
    }
    if (data.containsKey('periode_id')) {
      context.handle(
        _periodeIdMeta,
        periodeId.isAcceptableOrUnknown(data['periode_id']!, _periodeIdMeta),
      );
    } else if (isInserting) {
      context.missing(_periodeIdMeta);
    }
    if (data.containsKey('status')) {
      context.handle(
        _statusMeta,
        status.isAcceptableOrUnknown(data['status']!, _statusMeta),
      );
    } else if (isInserting) {
      context.missing(_statusMeta);
    }
    if (data.containsKey('tanggal_tugas')) {
      context.handle(
        _tanggalTugasMeta,
        tanggalTugas.isAcceptableOrUnknown(
          data['tanggal_tugas']!,
          _tanggalTugasMeta,
        ),
      );
    }
    if (data.containsKey('jumlah_rumah')) {
      context.handle(
        _jumlahRumahMeta,
        jumlahRumah.isAcceptableOrUnknown(
          data['jumlah_rumah']!,
          _jumlahRumahMeta,
        ),
      );
    }
    if (data.containsKey('total_tercatat')) {
      context.handle(
        _totalTercatatMeta,
        totalTercatat.isAcceptableOrUnknown(
          data['total_tercatat']!,
          _totalTercatatMeta,
        ),
      );
    }
    if (data.containsKey('uang_diserahkan')) {
      context.handle(
        _uangDiserahkanMeta,
        uangDiserahkan.isAcceptableOrUnknown(
          data['uang_diserahkan']!,
          _uangDiserahkanMeta,
        ),
      );
    }
    if (data.containsKey('diserahkan_at')) {
      context.handle(
        _diserahkanAtMeta,
        diserahkanAt.isAcceptableOrUnknown(
          data['diserahkan_at']!,
          _diserahkanAtMeta,
        ),
      );
    }
    if (data.containsKey('catatan_petugas')) {
      context.handle(
        _catatanPetugasMeta,
        catatanPetugas.isAcceptableOrUnknown(
          data['catatan_petugas']!,
          _catatanPetugasMeta,
        ),
      );
    }
    if (data.containsKey('keputusan_verifikasi')) {
      context.handle(
        _keputusanVerifikasiMeta,
        keputusanVerifikasi.isAcceptableOrUnknown(
          data['keputusan_verifikasi']!,
          _keputusanVerifikasiMeta,
        ),
      );
    }
    if (data.containsKey('catatan_verifikasi')) {
      context.handle(
        _catatanVerifikasiMeta,
        catatanVerifikasi.isAcceptableOrUnknown(
          data['catatan_verifikasi']!,
          _catatanVerifikasiMeta,
        ),
      );
    }
    if (data.containsKey('updated_at')) {
      context.handle(
        _updatedAtMeta,
        updatedAt.isAcceptableOrUnknown(data['updated_at']!, _updatedAtMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  TugasLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return TugasLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      jadwalId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jadwal_id'],
      )!,
      periodeId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}periode_id'],
      )!,
      status: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status'],
      )!,
      tanggalTugas: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tanggal_tugas'],
      ),
      jumlahRumah: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}jumlah_rumah'],
      ),
      totalTercatat: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}total_tercatat'],
      ),
      uangDiserahkan: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}uang_diserahkan'],
      ),
      diserahkanAt: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}diserahkan_at'],
      ),
      catatanPetugas: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catatan_petugas'],
      ),
      keputusanVerifikasi: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}keputusan_verifikasi'],
      ),
      catatanVerifikasi: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catatan_verifikasi'],
      ),
      updatedAt: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}updated_at'],
      ),
    );
  }

  @override
  $TugasLokalTable createAlias(String alias) {
    return $TugasLokalTable(attachedDatabase, alias);
  }
}

class TugasLokalData extends DataClass implements Insertable<TugasLokalData> {
  final String id;
  final String jadwalId;
  final String periodeId;
  final String status;
  final String? tanggalTugas;
  final int? jumlahRumah;
  final int? totalTercatat;
  final int? uangDiserahkan;
  final DateTime? diserahkanAt;
  final String? catatanPetugas;

  /// Keputusan & catatan verifikasi Admin terakhir (mis. alasan penolakan). Skema v2.
  final String? keputusanVerifikasi;
  final String? catatanVerifikasi;
  final DateTime? updatedAt;
  const TugasLokalData({
    required this.id,
    required this.jadwalId,
    required this.periodeId,
    required this.status,
    this.tanggalTugas,
    this.jumlahRumah,
    this.totalTercatat,
    this.uangDiserahkan,
    this.diserahkanAt,
    this.catatanPetugas,
    this.keputusanVerifikasi,
    this.catatanVerifikasi,
    this.updatedAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['jadwal_id'] = Variable<String>(jadwalId);
    map['periode_id'] = Variable<String>(periodeId);
    map['status'] = Variable<String>(status);
    if (!nullToAbsent || tanggalTugas != null) {
      map['tanggal_tugas'] = Variable<String>(tanggalTugas);
    }
    if (!nullToAbsent || jumlahRumah != null) {
      map['jumlah_rumah'] = Variable<int>(jumlahRumah);
    }
    if (!nullToAbsent || totalTercatat != null) {
      map['total_tercatat'] = Variable<int>(totalTercatat);
    }
    if (!nullToAbsent || uangDiserahkan != null) {
      map['uang_diserahkan'] = Variable<int>(uangDiserahkan);
    }
    if (!nullToAbsent || diserahkanAt != null) {
      map['diserahkan_at'] = Variable<DateTime>(diserahkanAt);
    }
    if (!nullToAbsent || catatanPetugas != null) {
      map['catatan_petugas'] = Variable<String>(catatanPetugas);
    }
    if (!nullToAbsent || keputusanVerifikasi != null) {
      map['keputusan_verifikasi'] = Variable<String>(keputusanVerifikasi);
    }
    if (!nullToAbsent || catatanVerifikasi != null) {
      map['catatan_verifikasi'] = Variable<String>(catatanVerifikasi);
    }
    if (!nullToAbsent || updatedAt != null) {
      map['updated_at'] = Variable<DateTime>(updatedAt);
    }
    return map;
  }

  TugasLokalCompanion toCompanion(bool nullToAbsent) {
    return TugasLokalCompanion(
      id: Value(id),
      jadwalId: Value(jadwalId),
      periodeId: Value(periodeId),
      status: Value(status),
      tanggalTugas: tanggalTugas == null && nullToAbsent
          ? const Value.absent()
          : Value(tanggalTugas),
      jumlahRumah: jumlahRumah == null && nullToAbsent
          ? const Value.absent()
          : Value(jumlahRumah),
      totalTercatat: totalTercatat == null && nullToAbsent
          ? const Value.absent()
          : Value(totalTercatat),
      uangDiserahkan: uangDiserahkan == null && nullToAbsent
          ? const Value.absent()
          : Value(uangDiserahkan),
      diserahkanAt: diserahkanAt == null && nullToAbsent
          ? const Value.absent()
          : Value(diserahkanAt),
      catatanPetugas: catatanPetugas == null && nullToAbsent
          ? const Value.absent()
          : Value(catatanPetugas),
      keputusanVerifikasi: keputusanVerifikasi == null && nullToAbsent
          ? const Value.absent()
          : Value(keputusanVerifikasi),
      catatanVerifikasi: catatanVerifikasi == null && nullToAbsent
          ? const Value.absent()
          : Value(catatanVerifikasi),
      updatedAt: updatedAt == null && nullToAbsent
          ? const Value.absent()
          : Value(updatedAt),
    );
  }

  factory TugasLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return TugasLokalData(
      id: serializer.fromJson<String>(json['id']),
      jadwalId: serializer.fromJson<String>(json['jadwalId']),
      periodeId: serializer.fromJson<String>(json['periodeId']),
      status: serializer.fromJson<String>(json['status']),
      tanggalTugas: serializer.fromJson<String?>(json['tanggalTugas']),
      jumlahRumah: serializer.fromJson<int?>(json['jumlahRumah']),
      totalTercatat: serializer.fromJson<int?>(json['totalTercatat']),
      uangDiserahkan: serializer.fromJson<int?>(json['uangDiserahkan']),
      diserahkanAt: serializer.fromJson<DateTime?>(json['diserahkanAt']),
      catatanPetugas: serializer.fromJson<String?>(json['catatanPetugas']),
      keputusanVerifikasi: serializer.fromJson<String?>(
        json['keputusanVerifikasi'],
      ),
      catatanVerifikasi: serializer.fromJson<String?>(
        json['catatanVerifikasi'],
      ),
      updatedAt: serializer.fromJson<DateTime?>(json['updatedAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'jadwalId': serializer.toJson<String>(jadwalId),
      'periodeId': serializer.toJson<String>(periodeId),
      'status': serializer.toJson<String>(status),
      'tanggalTugas': serializer.toJson<String?>(tanggalTugas),
      'jumlahRumah': serializer.toJson<int?>(jumlahRumah),
      'totalTercatat': serializer.toJson<int?>(totalTercatat),
      'uangDiserahkan': serializer.toJson<int?>(uangDiserahkan),
      'diserahkanAt': serializer.toJson<DateTime?>(diserahkanAt),
      'catatanPetugas': serializer.toJson<String?>(catatanPetugas),
      'keputusanVerifikasi': serializer.toJson<String?>(keputusanVerifikasi),
      'catatanVerifikasi': serializer.toJson<String?>(catatanVerifikasi),
      'updatedAt': serializer.toJson<DateTime?>(updatedAt),
    };
  }

  TugasLokalData copyWith({
    String? id,
    String? jadwalId,
    String? periodeId,
    String? status,
    Value<String?> tanggalTugas = const Value.absent(),
    Value<int?> jumlahRumah = const Value.absent(),
    Value<int?> totalTercatat = const Value.absent(),
    Value<int?> uangDiserahkan = const Value.absent(),
    Value<DateTime?> diserahkanAt = const Value.absent(),
    Value<String?> catatanPetugas = const Value.absent(),
    Value<String?> keputusanVerifikasi = const Value.absent(),
    Value<String?> catatanVerifikasi = const Value.absent(),
    Value<DateTime?> updatedAt = const Value.absent(),
  }) => TugasLokalData(
    id: id ?? this.id,
    jadwalId: jadwalId ?? this.jadwalId,
    periodeId: periodeId ?? this.periodeId,
    status: status ?? this.status,
    tanggalTugas: tanggalTugas.present ? tanggalTugas.value : this.tanggalTugas,
    jumlahRumah: jumlahRumah.present ? jumlahRumah.value : this.jumlahRumah,
    totalTercatat: totalTercatat.present
        ? totalTercatat.value
        : this.totalTercatat,
    uangDiserahkan: uangDiserahkan.present
        ? uangDiserahkan.value
        : this.uangDiserahkan,
    diserahkanAt: diserahkanAt.present ? diserahkanAt.value : this.diserahkanAt,
    catatanPetugas: catatanPetugas.present
        ? catatanPetugas.value
        : this.catatanPetugas,
    keputusanVerifikasi: keputusanVerifikasi.present
        ? keputusanVerifikasi.value
        : this.keputusanVerifikasi,
    catatanVerifikasi: catatanVerifikasi.present
        ? catatanVerifikasi.value
        : this.catatanVerifikasi,
    updatedAt: updatedAt.present ? updatedAt.value : this.updatedAt,
  );
  TugasLokalData copyWithCompanion(TugasLokalCompanion data) {
    return TugasLokalData(
      id: data.id.present ? data.id.value : this.id,
      jadwalId: data.jadwalId.present ? data.jadwalId.value : this.jadwalId,
      periodeId: data.periodeId.present ? data.periodeId.value : this.periodeId,
      status: data.status.present ? data.status.value : this.status,
      tanggalTugas: data.tanggalTugas.present
          ? data.tanggalTugas.value
          : this.tanggalTugas,
      jumlahRumah: data.jumlahRumah.present
          ? data.jumlahRumah.value
          : this.jumlahRumah,
      totalTercatat: data.totalTercatat.present
          ? data.totalTercatat.value
          : this.totalTercatat,
      uangDiserahkan: data.uangDiserahkan.present
          ? data.uangDiserahkan.value
          : this.uangDiserahkan,
      diserahkanAt: data.diserahkanAt.present
          ? data.diserahkanAt.value
          : this.diserahkanAt,
      catatanPetugas: data.catatanPetugas.present
          ? data.catatanPetugas.value
          : this.catatanPetugas,
      keputusanVerifikasi: data.keputusanVerifikasi.present
          ? data.keputusanVerifikasi.value
          : this.keputusanVerifikasi,
      catatanVerifikasi: data.catatanVerifikasi.present
          ? data.catatanVerifikasi.value
          : this.catatanVerifikasi,
      updatedAt: data.updatedAt.present ? data.updatedAt.value : this.updatedAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('TugasLokalData(')
          ..write('id: $id, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('periodeId: $periodeId, ')
          ..write('status: $status, ')
          ..write('tanggalTugas: $tanggalTugas, ')
          ..write('jumlahRumah: $jumlahRumah, ')
          ..write('totalTercatat: $totalTercatat, ')
          ..write('uangDiserahkan: $uangDiserahkan, ')
          ..write('diserahkanAt: $diserahkanAt, ')
          ..write('catatanPetugas: $catatanPetugas, ')
          ..write('keputusanVerifikasi: $keputusanVerifikasi, ')
          ..write('catatanVerifikasi: $catatanVerifikasi, ')
          ..write('updatedAt: $updatedAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    jadwalId,
    periodeId,
    status,
    tanggalTugas,
    jumlahRumah,
    totalTercatat,
    uangDiserahkan,
    diserahkanAt,
    catatanPetugas,
    keputusanVerifikasi,
    catatanVerifikasi,
    updatedAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is TugasLokalData &&
          other.id == this.id &&
          other.jadwalId == this.jadwalId &&
          other.periodeId == this.periodeId &&
          other.status == this.status &&
          other.tanggalTugas == this.tanggalTugas &&
          other.jumlahRumah == this.jumlahRumah &&
          other.totalTercatat == this.totalTercatat &&
          other.uangDiserahkan == this.uangDiserahkan &&
          other.diserahkanAt == this.diserahkanAt &&
          other.catatanPetugas == this.catatanPetugas &&
          other.keputusanVerifikasi == this.keputusanVerifikasi &&
          other.catatanVerifikasi == this.catatanVerifikasi &&
          other.updatedAt == this.updatedAt);
}

class TugasLokalCompanion extends UpdateCompanion<TugasLokalData> {
  final Value<String> id;
  final Value<String> jadwalId;
  final Value<String> periodeId;
  final Value<String> status;
  final Value<String?> tanggalTugas;
  final Value<int?> jumlahRumah;
  final Value<int?> totalTercatat;
  final Value<int?> uangDiserahkan;
  final Value<DateTime?> diserahkanAt;
  final Value<String?> catatanPetugas;
  final Value<String?> keputusanVerifikasi;
  final Value<String?> catatanVerifikasi;
  final Value<DateTime?> updatedAt;
  final Value<int> rowid;
  const TugasLokalCompanion({
    this.id = const Value.absent(),
    this.jadwalId = const Value.absent(),
    this.periodeId = const Value.absent(),
    this.status = const Value.absent(),
    this.tanggalTugas = const Value.absent(),
    this.jumlahRumah = const Value.absent(),
    this.totalTercatat = const Value.absent(),
    this.uangDiserahkan = const Value.absent(),
    this.diserahkanAt = const Value.absent(),
    this.catatanPetugas = const Value.absent(),
    this.keputusanVerifikasi = const Value.absent(),
    this.catatanVerifikasi = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  TugasLokalCompanion.insert({
    required String id,
    required String jadwalId,
    required String periodeId,
    required String status,
    this.tanggalTugas = const Value.absent(),
    this.jumlahRumah = const Value.absent(),
    this.totalTercatat = const Value.absent(),
    this.uangDiserahkan = const Value.absent(),
    this.diserahkanAt = const Value.absent(),
    this.catatanPetugas = const Value.absent(),
    this.keputusanVerifikasi = const Value.absent(),
    this.catatanVerifikasi = const Value.absent(),
    this.updatedAt = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       jadwalId = Value(jadwalId),
       periodeId = Value(periodeId),
       status = Value(status);
  static Insertable<TugasLokalData> custom({
    Expression<String>? id,
    Expression<String>? jadwalId,
    Expression<String>? periodeId,
    Expression<String>? status,
    Expression<String>? tanggalTugas,
    Expression<int>? jumlahRumah,
    Expression<int>? totalTercatat,
    Expression<int>? uangDiserahkan,
    Expression<DateTime>? diserahkanAt,
    Expression<String>? catatanPetugas,
    Expression<String>? keputusanVerifikasi,
    Expression<String>? catatanVerifikasi,
    Expression<DateTime>? updatedAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (jadwalId != null) 'jadwal_id': jadwalId,
      if (periodeId != null) 'periode_id': periodeId,
      if (status != null) 'status': status,
      if (tanggalTugas != null) 'tanggal_tugas': tanggalTugas,
      if (jumlahRumah != null) 'jumlah_rumah': jumlahRumah,
      if (totalTercatat != null) 'total_tercatat': totalTercatat,
      if (uangDiserahkan != null) 'uang_diserahkan': uangDiserahkan,
      if (diserahkanAt != null) 'diserahkan_at': diserahkanAt,
      if (catatanPetugas != null) 'catatan_petugas': catatanPetugas,
      if (keputusanVerifikasi != null)
        'keputusan_verifikasi': keputusanVerifikasi,
      if (catatanVerifikasi != null) 'catatan_verifikasi': catatanVerifikasi,
      if (updatedAt != null) 'updated_at': updatedAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  TugasLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? jadwalId,
    Value<String>? periodeId,
    Value<String>? status,
    Value<String?>? tanggalTugas,
    Value<int?>? jumlahRumah,
    Value<int?>? totalTercatat,
    Value<int?>? uangDiserahkan,
    Value<DateTime?>? diserahkanAt,
    Value<String?>? catatanPetugas,
    Value<String?>? keputusanVerifikasi,
    Value<String?>? catatanVerifikasi,
    Value<DateTime?>? updatedAt,
    Value<int>? rowid,
  }) {
    return TugasLokalCompanion(
      id: id ?? this.id,
      jadwalId: jadwalId ?? this.jadwalId,
      periodeId: periodeId ?? this.periodeId,
      status: status ?? this.status,
      tanggalTugas: tanggalTugas ?? this.tanggalTugas,
      jumlahRumah: jumlahRumah ?? this.jumlahRumah,
      totalTercatat: totalTercatat ?? this.totalTercatat,
      uangDiserahkan: uangDiserahkan ?? this.uangDiserahkan,
      diserahkanAt: diserahkanAt ?? this.diserahkanAt,
      catatanPetugas: catatanPetugas ?? this.catatanPetugas,
      keputusanVerifikasi: keputusanVerifikasi ?? this.keputusanVerifikasi,
      catatanVerifikasi: catatanVerifikasi ?? this.catatanVerifikasi,
      updatedAt: updatedAt ?? this.updatedAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (jadwalId.present) {
      map['jadwal_id'] = Variable<String>(jadwalId.value);
    }
    if (periodeId.present) {
      map['periode_id'] = Variable<String>(periodeId.value);
    }
    if (status.present) {
      map['status'] = Variable<String>(status.value);
    }
    if (tanggalTugas.present) {
      map['tanggal_tugas'] = Variable<String>(tanggalTugas.value);
    }
    if (jumlahRumah.present) {
      map['jumlah_rumah'] = Variable<int>(jumlahRumah.value);
    }
    if (totalTercatat.present) {
      map['total_tercatat'] = Variable<int>(totalTercatat.value);
    }
    if (uangDiserahkan.present) {
      map['uang_diserahkan'] = Variable<int>(uangDiserahkan.value);
    }
    if (diserahkanAt.present) {
      map['diserahkan_at'] = Variable<DateTime>(diserahkanAt.value);
    }
    if (catatanPetugas.present) {
      map['catatan_petugas'] = Variable<String>(catatanPetugas.value);
    }
    if (keputusanVerifikasi.present) {
      map['keputusan_verifikasi'] = Variable<String>(keputusanVerifikasi.value);
    }
    if (catatanVerifikasi.present) {
      map['catatan_verifikasi'] = Variable<String>(catatanVerifikasi.value);
    }
    if (updatedAt.present) {
      map['updated_at'] = Variable<DateTime>(updatedAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('TugasLokalCompanion(')
          ..write('id: $id, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('periodeId: $periodeId, ')
          ..write('status: $status, ')
          ..write('tanggalTugas: $tanggalTugas, ')
          ..write('jumlahRumah: $jumlahRumah, ')
          ..write('totalTercatat: $totalTercatat, ')
          ..write('uangDiserahkan: $uangDiserahkan, ')
          ..write('diserahkanAt: $diserahkanAt, ')
          ..write('catatanPetugas: $catatanPetugas, ')
          ..write('keputusanVerifikasi: $keputusanVerifikasi, ')
          ..write('catatanVerifikasi: $catatanVerifikasi, ')
          ..write('updatedAt: $updatedAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $AbsensiLokalTable extends AbsensiLokal
    with TableInfo<$AbsensiLokalTable, AbsensiLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $AbsensiLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _jadwalIdMeta = const VerificationMeta(
    'jadwalId',
  );
  @override
  late final GeneratedColumn<String> jadwalId = GeneratedColumn<String>(
    'jadwal_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways('UNIQUE'),
  );
  static const VerificationMeta _waktuMasukMeta = const VerificationMeta(
    'waktuMasuk',
  );
  @override
  late final GeneratedColumn<DateTime> waktuMasuk = GeneratedColumn<DateTime>(
    'waktu_masuk',
    aliasedName,
    true,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _waktuPulangMeta = const VerificationMeta(
    'waktuPulang',
  );
  @override
  late final GeneratedColumn<DateTime> waktuPulang = GeneratedColumn<DateTime>(
    'waktu_pulang',
    aliasedName,
    true,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _waktuMasukPerangkatMeta =
      const VerificationMeta('waktuMasukPerangkat');
  @override
  late final GeneratedColumn<DateTime> waktuMasukPerangkat =
      GeneratedColumn<DateTime>(
        'waktu_masuk_perangkat',
        aliasedName,
        true,
        type: DriftSqlType.dateTime,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _waktuPulangPerangkatMeta =
      const VerificationMeta('waktuPulangPerangkat');
  @override
  late final GeneratedColumn<DateTime> waktuPulangPerangkat =
      GeneratedColumn<DateTime>(
        'waktu_pulang_perangkat',
        aliasedName,
        true,
        type: DriftSqlType.dateTime,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _sumberMasukMeta = const VerificationMeta(
    'sumberMasuk',
  );
  @override
  late final GeneratedColumn<String> sumberMasuk = GeneratedColumn<String>(
    'sumber_masuk',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _sumberPulangMeta = const VerificationMeta(
    'sumberPulang',
  );
  @override
  late final GeneratedColumn<String> sumberPulang = GeneratedColumn<String>(
    'sumber_pulang',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _statusMeta = const VerificationMeta('status');
  @override
  late final GeneratedColumn<String> status = GeneratedColumn<String>(
    'status',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _catatanMeta = const VerificationMeta(
    'catatan',
  );
  @override
  late final GeneratedColumn<String> catatan = GeneratedColumn<String>(
    'catatan',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _masukTertundaMeta = const VerificationMeta(
    'masukTertunda',
  );
  @override
  late final GeneratedColumn<bool> masukTertunda = GeneratedColumn<bool>(
    'masuk_tertunda',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("masuk_tertunda" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _pulangTertundaMeta = const VerificationMeta(
    'pulangTertunda',
  );
  @override
  late final GeneratedColumn<bool> pulangTertunda = GeneratedColumn<bool>(
    'pulang_tertunda',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("pulang_tertunda" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _kodeSyncMeta = const VerificationMeta(
    'kodeSync',
  );
  @override
  late final GeneratedColumn<String> kodeSync = GeneratedColumn<String>(
    'kode_sync',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _pesanSyncMeta = const VerificationMeta(
    'pesanSync',
  );
  @override
  late final GeneratedColumn<String> pesanSync = GeneratedColumn<String>(
    'pesan_sync',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    jadwalId,
    waktuMasuk,
    waktuPulang,
    waktuMasukPerangkat,
    waktuPulangPerangkat,
    sumberMasuk,
    sumberPulang,
    status,
    catatan,
    masukTertunda,
    pulangTertunda,
    kodeSync,
    pesanSync,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'absensi_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<AbsensiLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('jadwal_id')) {
      context.handle(
        _jadwalIdMeta,
        jadwalId.isAcceptableOrUnknown(data['jadwal_id']!, _jadwalIdMeta),
      );
    } else if (isInserting) {
      context.missing(_jadwalIdMeta);
    }
    if (data.containsKey('waktu_masuk')) {
      context.handle(
        _waktuMasukMeta,
        waktuMasuk.isAcceptableOrUnknown(data['waktu_masuk']!, _waktuMasukMeta),
      );
    }
    if (data.containsKey('waktu_pulang')) {
      context.handle(
        _waktuPulangMeta,
        waktuPulang.isAcceptableOrUnknown(
          data['waktu_pulang']!,
          _waktuPulangMeta,
        ),
      );
    }
    if (data.containsKey('waktu_masuk_perangkat')) {
      context.handle(
        _waktuMasukPerangkatMeta,
        waktuMasukPerangkat.isAcceptableOrUnknown(
          data['waktu_masuk_perangkat']!,
          _waktuMasukPerangkatMeta,
        ),
      );
    }
    if (data.containsKey('waktu_pulang_perangkat')) {
      context.handle(
        _waktuPulangPerangkatMeta,
        waktuPulangPerangkat.isAcceptableOrUnknown(
          data['waktu_pulang_perangkat']!,
          _waktuPulangPerangkatMeta,
        ),
      );
    }
    if (data.containsKey('sumber_masuk')) {
      context.handle(
        _sumberMasukMeta,
        sumberMasuk.isAcceptableOrUnknown(
          data['sumber_masuk']!,
          _sumberMasukMeta,
        ),
      );
    }
    if (data.containsKey('sumber_pulang')) {
      context.handle(
        _sumberPulangMeta,
        sumberPulang.isAcceptableOrUnknown(
          data['sumber_pulang']!,
          _sumberPulangMeta,
        ),
      );
    }
    if (data.containsKey('status')) {
      context.handle(
        _statusMeta,
        status.isAcceptableOrUnknown(data['status']!, _statusMeta),
      );
    }
    if (data.containsKey('catatan')) {
      context.handle(
        _catatanMeta,
        catatan.isAcceptableOrUnknown(data['catatan']!, _catatanMeta),
      );
    }
    if (data.containsKey('masuk_tertunda')) {
      context.handle(
        _masukTertundaMeta,
        masukTertunda.isAcceptableOrUnknown(
          data['masuk_tertunda']!,
          _masukTertundaMeta,
        ),
      );
    }
    if (data.containsKey('pulang_tertunda')) {
      context.handle(
        _pulangTertundaMeta,
        pulangTertunda.isAcceptableOrUnknown(
          data['pulang_tertunda']!,
          _pulangTertundaMeta,
        ),
      );
    }
    if (data.containsKey('kode_sync')) {
      context.handle(
        _kodeSyncMeta,
        kodeSync.isAcceptableOrUnknown(data['kode_sync']!, _kodeSyncMeta),
      );
    }
    if (data.containsKey('pesan_sync')) {
      context.handle(
        _pesanSyncMeta,
        pesanSync.isAcceptableOrUnknown(data['pesan_sync']!, _pesanSyncMeta),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  AbsensiLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return AbsensiLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      jadwalId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jadwal_id'],
      )!,
      waktuMasuk: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}waktu_masuk'],
      ),
      waktuPulang: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}waktu_pulang'],
      ),
      waktuMasukPerangkat: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}waktu_masuk_perangkat'],
      ),
      waktuPulangPerangkat: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}waktu_pulang_perangkat'],
      ),
      sumberMasuk: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}sumber_masuk'],
      ),
      sumberPulang: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}sumber_pulang'],
      ),
      status: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status'],
      ),
      catatan: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catatan'],
      ),
      masukTertunda: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}masuk_tertunda'],
      )!,
      pulangTertunda: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}pulang_tertunda'],
      )!,
      kodeSync: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}kode_sync'],
      ),
      pesanSync: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pesan_sync'],
      ),
    );
  }

  @override
  $AbsensiLokalTable createAlias(String alias) {
    return $AbsensiLokalTable(attachedDatabase, alias);
  }
}

class AbsensiLokalData extends DataClass
    implements Insertable<AbsensiLokalData> {
  final String id;
  final String jadwalId;
  final DateTime? waktuMasuk;
  final DateTime? waktuPulang;
  final DateTime? waktuMasukPerangkat;
  final DateTime? waktuPulangPerangkat;
  final String? sumberMasuk;
  final String? sumberPulang;
  final String? status;
  final String? catatan;
  final bool masukTertunda;
  final bool pulangTertunda;
  final String? kodeSync;
  final String? pesanSync;
  const AbsensiLokalData({
    required this.id,
    required this.jadwalId,
    this.waktuMasuk,
    this.waktuPulang,
    this.waktuMasukPerangkat,
    this.waktuPulangPerangkat,
    this.sumberMasuk,
    this.sumberPulang,
    this.status,
    this.catatan,
    required this.masukTertunda,
    required this.pulangTertunda,
    this.kodeSync,
    this.pesanSync,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['jadwal_id'] = Variable<String>(jadwalId);
    if (!nullToAbsent || waktuMasuk != null) {
      map['waktu_masuk'] = Variable<DateTime>(waktuMasuk);
    }
    if (!nullToAbsent || waktuPulang != null) {
      map['waktu_pulang'] = Variable<DateTime>(waktuPulang);
    }
    if (!nullToAbsent || waktuMasukPerangkat != null) {
      map['waktu_masuk_perangkat'] = Variable<DateTime>(waktuMasukPerangkat);
    }
    if (!nullToAbsent || waktuPulangPerangkat != null) {
      map['waktu_pulang_perangkat'] = Variable<DateTime>(waktuPulangPerangkat);
    }
    if (!nullToAbsent || sumberMasuk != null) {
      map['sumber_masuk'] = Variable<String>(sumberMasuk);
    }
    if (!nullToAbsent || sumberPulang != null) {
      map['sumber_pulang'] = Variable<String>(sumberPulang);
    }
    if (!nullToAbsent || status != null) {
      map['status'] = Variable<String>(status);
    }
    if (!nullToAbsent || catatan != null) {
      map['catatan'] = Variable<String>(catatan);
    }
    map['masuk_tertunda'] = Variable<bool>(masukTertunda);
    map['pulang_tertunda'] = Variable<bool>(pulangTertunda);
    if (!nullToAbsent || kodeSync != null) {
      map['kode_sync'] = Variable<String>(kodeSync);
    }
    if (!nullToAbsent || pesanSync != null) {
      map['pesan_sync'] = Variable<String>(pesanSync);
    }
    return map;
  }

  AbsensiLokalCompanion toCompanion(bool nullToAbsent) {
    return AbsensiLokalCompanion(
      id: Value(id),
      jadwalId: Value(jadwalId),
      waktuMasuk: waktuMasuk == null && nullToAbsent
          ? const Value.absent()
          : Value(waktuMasuk),
      waktuPulang: waktuPulang == null && nullToAbsent
          ? const Value.absent()
          : Value(waktuPulang),
      waktuMasukPerangkat: waktuMasukPerangkat == null && nullToAbsent
          ? const Value.absent()
          : Value(waktuMasukPerangkat),
      waktuPulangPerangkat: waktuPulangPerangkat == null && nullToAbsent
          ? const Value.absent()
          : Value(waktuPulangPerangkat),
      sumberMasuk: sumberMasuk == null && nullToAbsent
          ? const Value.absent()
          : Value(sumberMasuk),
      sumberPulang: sumberPulang == null && nullToAbsent
          ? const Value.absent()
          : Value(sumberPulang),
      status: status == null && nullToAbsent
          ? const Value.absent()
          : Value(status),
      catatan: catatan == null && nullToAbsent
          ? const Value.absent()
          : Value(catatan),
      masukTertunda: Value(masukTertunda),
      pulangTertunda: Value(pulangTertunda),
      kodeSync: kodeSync == null && nullToAbsent
          ? const Value.absent()
          : Value(kodeSync),
      pesanSync: pesanSync == null && nullToAbsent
          ? const Value.absent()
          : Value(pesanSync),
    );
  }

  factory AbsensiLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return AbsensiLokalData(
      id: serializer.fromJson<String>(json['id']),
      jadwalId: serializer.fromJson<String>(json['jadwalId']),
      waktuMasuk: serializer.fromJson<DateTime?>(json['waktuMasuk']),
      waktuPulang: serializer.fromJson<DateTime?>(json['waktuPulang']),
      waktuMasukPerangkat: serializer.fromJson<DateTime?>(
        json['waktuMasukPerangkat'],
      ),
      waktuPulangPerangkat: serializer.fromJson<DateTime?>(
        json['waktuPulangPerangkat'],
      ),
      sumberMasuk: serializer.fromJson<String?>(json['sumberMasuk']),
      sumberPulang: serializer.fromJson<String?>(json['sumberPulang']),
      status: serializer.fromJson<String?>(json['status']),
      catatan: serializer.fromJson<String?>(json['catatan']),
      masukTertunda: serializer.fromJson<bool>(json['masukTertunda']),
      pulangTertunda: serializer.fromJson<bool>(json['pulangTertunda']),
      kodeSync: serializer.fromJson<String?>(json['kodeSync']),
      pesanSync: serializer.fromJson<String?>(json['pesanSync']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'jadwalId': serializer.toJson<String>(jadwalId),
      'waktuMasuk': serializer.toJson<DateTime?>(waktuMasuk),
      'waktuPulang': serializer.toJson<DateTime?>(waktuPulang),
      'waktuMasukPerangkat': serializer.toJson<DateTime?>(waktuMasukPerangkat),
      'waktuPulangPerangkat': serializer.toJson<DateTime?>(
        waktuPulangPerangkat,
      ),
      'sumberMasuk': serializer.toJson<String?>(sumberMasuk),
      'sumberPulang': serializer.toJson<String?>(sumberPulang),
      'status': serializer.toJson<String?>(status),
      'catatan': serializer.toJson<String?>(catatan),
      'masukTertunda': serializer.toJson<bool>(masukTertunda),
      'pulangTertunda': serializer.toJson<bool>(pulangTertunda),
      'kodeSync': serializer.toJson<String?>(kodeSync),
      'pesanSync': serializer.toJson<String?>(pesanSync),
    };
  }

  AbsensiLokalData copyWith({
    String? id,
    String? jadwalId,
    Value<DateTime?> waktuMasuk = const Value.absent(),
    Value<DateTime?> waktuPulang = const Value.absent(),
    Value<DateTime?> waktuMasukPerangkat = const Value.absent(),
    Value<DateTime?> waktuPulangPerangkat = const Value.absent(),
    Value<String?> sumberMasuk = const Value.absent(),
    Value<String?> sumberPulang = const Value.absent(),
    Value<String?> status = const Value.absent(),
    Value<String?> catatan = const Value.absent(),
    bool? masukTertunda,
    bool? pulangTertunda,
    Value<String?> kodeSync = const Value.absent(),
    Value<String?> pesanSync = const Value.absent(),
  }) => AbsensiLokalData(
    id: id ?? this.id,
    jadwalId: jadwalId ?? this.jadwalId,
    waktuMasuk: waktuMasuk.present ? waktuMasuk.value : this.waktuMasuk,
    waktuPulang: waktuPulang.present ? waktuPulang.value : this.waktuPulang,
    waktuMasukPerangkat: waktuMasukPerangkat.present
        ? waktuMasukPerangkat.value
        : this.waktuMasukPerangkat,
    waktuPulangPerangkat: waktuPulangPerangkat.present
        ? waktuPulangPerangkat.value
        : this.waktuPulangPerangkat,
    sumberMasuk: sumberMasuk.present ? sumberMasuk.value : this.sumberMasuk,
    sumberPulang: sumberPulang.present ? sumberPulang.value : this.sumberPulang,
    status: status.present ? status.value : this.status,
    catatan: catatan.present ? catatan.value : this.catatan,
    masukTertunda: masukTertunda ?? this.masukTertunda,
    pulangTertunda: pulangTertunda ?? this.pulangTertunda,
    kodeSync: kodeSync.present ? kodeSync.value : this.kodeSync,
    pesanSync: pesanSync.present ? pesanSync.value : this.pesanSync,
  );
  AbsensiLokalData copyWithCompanion(AbsensiLokalCompanion data) {
    return AbsensiLokalData(
      id: data.id.present ? data.id.value : this.id,
      jadwalId: data.jadwalId.present ? data.jadwalId.value : this.jadwalId,
      waktuMasuk: data.waktuMasuk.present
          ? data.waktuMasuk.value
          : this.waktuMasuk,
      waktuPulang: data.waktuPulang.present
          ? data.waktuPulang.value
          : this.waktuPulang,
      waktuMasukPerangkat: data.waktuMasukPerangkat.present
          ? data.waktuMasukPerangkat.value
          : this.waktuMasukPerangkat,
      waktuPulangPerangkat: data.waktuPulangPerangkat.present
          ? data.waktuPulangPerangkat.value
          : this.waktuPulangPerangkat,
      sumberMasuk: data.sumberMasuk.present
          ? data.sumberMasuk.value
          : this.sumberMasuk,
      sumberPulang: data.sumberPulang.present
          ? data.sumberPulang.value
          : this.sumberPulang,
      status: data.status.present ? data.status.value : this.status,
      catatan: data.catatan.present ? data.catatan.value : this.catatan,
      masukTertunda: data.masukTertunda.present
          ? data.masukTertunda.value
          : this.masukTertunda,
      pulangTertunda: data.pulangTertunda.present
          ? data.pulangTertunda.value
          : this.pulangTertunda,
      kodeSync: data.kodeSync.present ? data.kodeSync.value : this.kodeSync,
      pesanSync: data.pesanSync.present ? data.pesanSync.value : this.pesanSync,
    );
  }

  @override
  String toString() {
    return (StringBuffer('AbsensiLokalData(')
          ..write('id: $id, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('waktuMasuk: $waktuMasuk, ')
          ..write('waktuPulang: $waktuPulang, ')
          ..write('waktuMasukPerangkat: $waktuMasukPerangkat, ')
          ..write('waktuPulangPerangkat: $waktuPulangPerangkat, ')
          ..write('sumberMasuk: $sumberMasuk, ')
          ..write('sumberPulang: $sumberPulang, ')
          ..write('status: $status, ')
          ..write('catatan: $catatan, ')
          ..write('masukTertunda: $masukTertunda, ')
          ..write('pulangTertunda: $pulangTertunda, ')
          ..write('kodeSync: $kodeSync, ')
          ..write('pesanSync: $pesanSync')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    jadwalId,
    waktuMasuk,
    waktuPulang,
    waktuMasukPerangkat,
    waktuPulangPerangkat,
    sumberMasuk,
    sumberPulang,
    status,
    catatan,
    masukTertunda,
    pulangTertunda,
    kodeSync,
    pesanSync,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AbsensiLokalData &&
          other.id == this.id &&
          other.jadwalId == this.jadwalId &&
          other.waktuMasuk == this.waktuMasuk &&
          other.waktuPulang == this.waktuPulang &&
          other.waktuMasukPerangkat == this.waktuMasukPerangkat &&
          other.waktuPulangPerangkat == this.waktuPulangPerangkat &&
          other.sumberMasuk == this.sumberMasuk &&
          other.sumberPulang == this.sumberPulang &&
          other.status == this.status &&
          other.catatan == this.catatan &&
          other.masukTertunda == this.masukTertunda &&
          other.pulangTertunda == this.pulangTertunda &&
          other.kodeSync == this.kodeSync &&
          other.pesanSync == this.pesanSync);
}

class AbsensiLokalCompanion extends UpdateCompanion<AbsensiLokalData> {
  final Value<String> id;
  final Value<String> jadwalId;
  final Value<DateTime?> waktuMasuk;
  final Value<DateTime?> waktuPulang;
  final Value<DateTime?> waktuMasukPerangkat;
  final Value<DateTime?> waktuPulangPerangkat;
  final Value<String?> sumberMasuk;
  final Value<String?> sumberPulang;
  final Value<String?> status;
  final Value<String?> catatan;
  final Value<bool> masukTertunda;
  final Value<bool> pulangTertunda;
  final Value<String?> kodeSync;
  final Value<String?> pesanSync;
  final Value<int> rowid;
  const AbsensiLokalCompanion({
    this.id = const Value.absent(),
    this.jadwalId = const Value.absent(),
    this.waktuMasuk = const Value.absent(),
    this.waktuPulang = const Value.absent(),
    this.waktuMasukPerangkat = const Value.absent(),
    this.waktuPulangPerangkat = const Value.absent(),
    this.sumberMasuk = const Value.absent(),
    this.sumberPulang = const Value.absent(),
    this.status = const Value.absent(),
    this.catatan = const Value.absent(),
    this.masukTertunda = const Value.absent(),
    this.pulangTertunda = const Value.absent(),
    this.kodeSync = const Value.absent(),
    this.pesanSync = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  AbsensiLokalCompanion.insert({
    required String id,
    required String jadwalId,
    this.waktuMasuk = const Value.absent(),
    this.waktuPulang = const Value.absent(),
    this.waktuMasukPerangkat = const Value.absent(),
    this.waktuPulangPerangkat = const Value.absent(),
    this.sumberMasuk = const Value.absent(),
    this.sumberPulang = const Value.absent(),
    this.status = const Value.absent(),
    this.catatan = const Value.absent(),
    this.masukTertunda = const Value.absent(),
    this.pulangTertunda = const Value.absent(),
    this.kodeSync = const Value.absent(),
    this.pesanSync = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       jadwalId = Value(jadwalId);
  static Insertable<AbsensiLokalData> custom({
    Expression<String>? id,
    Expression<String>? jadwalId,
    Expression<DateTime>? waktuMasuk,
    Expression<DateTime>? waktuPulang,
    Expression<DateTime>? waktuMasukPerangkat,
    Expression<DateTime>? waktuPulangPerangkat,
    Expression<String>? sumberMasuk,
    Expression<String>? sumberPulang,
    Expression<String>? status,
    Expression<String>? catatan,
    Expression<bool>? masukTertunda,
    Expression<bool>? pulangTertunda,
    Expression<String>? kodeSync,
    Expression<String>? pesanSync,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (jadwalId != null) 'jadwal_id': jadwalId,
      if (waktuMasuk != null) 'waktu_masuk': waktuMasuk,
      if (waktuPulang != null) 'waktu_pulang': waktuPulang,
      if (waktuMasukPerangkat != null)
        'waktu_masuk_perangkat': waktuMasukPerangkat,
      if (waktuPulangPerangkat != null)
        'waktu_pulang_perangkat': waktuPulangPerangkat,
      if (sumberMasuk != null) 'sumber_masuk': sumberMasuk,
      if (sumberPulang != null) 'sumber_pulang': sumberPulang,
      if (status != null) 'status': status,
      if (catatan != null) 'catatan': catatan,
      if (masukTertunda != null) 'masuk_tertunda': masukTertunda,
      if (pulangTertunda != null) 'pulang_tertunda': pulangTertunda,
      if (kodeSync != null) 'kode_sync': kodeSync,
      if (pesanSync != null) 'pesan_sync': pesanSync,
      if (rowid != null) 'rowid': rowid,
    });
  }

  AbsensiLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? jadwalId,
    Value<DateTime?>? waktuMasuk,
    Value<DateTime?>? waktuPulang,
    Value<DateTime?>? waktuMasukPerangkat,
    Value<DateTime?>? waktuPulangPerangkat,
    Value<String?>? sumberMasuk,
    Value<String?>? sumberPulang,
    Value<String?>? status,
    Value<String?>? catatan,
    Value<bool>? masukTertunda,
    Value<bool>? pulangTertunda,
    Value<String?>? kodeSync,
    Value<String?>? pesanSync,
    Value<int>? rowid,
  }) {
    return AbsensiLokalCompanion(
      id: id ?? this.id,
      jadwalId: jadwalId ?? this.jadwalId,
      waktuMasuk: waktuMasuk ?? this.waktuMasuk,
      waktuPulang: waktuPulang ?? this.waktuPulang,
      waktuMasukPerangkat: waktuMasukPerangkat ?? this.waktuMasukPerangkat,
      waktuPulangPerangkat: waktuPulangPerangkat ?? this.waktuPulangPerangkat,
      sumberMasuk: sumberMasuk ?? this.sumberMasuk,
      sumberPulang: sumberPulang ?? this.sumberPulang,
      status: status ?? this.status,
      catatan: catatan ?? this.catatan,
      masukTertunda: masukTertunda ?? this.masukTertunda,
      pulangTertunda: pulangTertunda ?? this.pulangTertunda,
      kodeSync: kodeSync ?? this.kodeSync,
      pesanSync: pesanSync ?? this.pesanSync,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (jadwalId.present) {
      map['jadwal_id'] = Variable<String>(jadwalId.value);
    }
    if (waktuMasuk.present) {
      map['waktu_masuk'] = Variable<DateTime>(waktuMasuk.value);
    }
    if (waktuPulang.present) {
      map['waktu_pulang'] = Variable<DateTime>(waktuPulang.value);
    }
    if (waktuMasukPerangkat.present) {
      map['waktu_masuk_perangkat'] = Variable<DateTime>(
        waktuMasukPerangkat.value,
      );
    }
    if (waktuPulangPerangkat.present) {
      map['waktu_pulang_perangkat'] = Variable<DateTime>(
        waktuPulangPerangkat.value,
      );
    }
    if (sumberMasuk.present) {
      map['sumber_masuk'] = Variable<String>(sumberMasuk.value);
    }
    if (sumberPulang.present) {
      map['sumber_pulang'] = Variable<String>(sumberPulang.value);
    }
    if (status.present) {
      map['status'] = Variable<String>(status.value);
    }
    if (catatan.present) {
      map['catatan'] = Variable<String>(catatan.value);
    }
    if (masukTertunda.present) {
      map['masuk_tertunda'] = Variable<bool>(masukTertunda.value);
    }
    if (pulangTertunda.present) {
      map['pulang_tertunda'] = Variable<bool>(pulangTertunda.value);
    }
    if (kodeSync.present) {
      map['kode_sync'] = Variable<String>(kodeSync.value);
    }
    if (pesanSync.present) {
      map['pesan_sync'] = Variable<String>(pesanSync.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('AbsensiLokalCompanion(')
          ..write('id: $id, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('waktuMasuk: $waktuMasuk, ')
          ..write('waktuPulang: $waktuPulang, ')
          ..write('waktuMasukPerangkat: $waktuMasukPerangkat, ')
          ..write('waktuPulangPerangkat: $waktuPulangPerangkat, ')
          ..write('sumberMasuk: $sumberMasuk, ')
          ..write('sumberPulang: $sumberPulang, ')
          ..write('status: $status, ')
          ..write('catatan: $catatan, ')
          ..write('masukTertunda: $masukTertunda, ')
          ..write('pulangTertunda: $pulangTertunda, ')
          ..write('kodeSync: $kodeSync, ')
          ..write('pesanSync: $pesanSync, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $PencatatanLokalTable extends PencatatanLokal
    with TableInfo<$PencatatanLokalTable, PencatatanLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $PencatatanLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<String> id = GeneratedColumn<String>(
    'id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _periodeIdMeta = const VerificationMeta(
    'periodeId',
  );
  @override
  late final GeneratedColumn<String> periodeId = GeneratedColumn<String>(
    'periode_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _rumahIdMeta = const VerificationMeta(
    'rumahId',
  );
  @override
  late final GeneratedColumn<String> rumahId = GeneratedColumn<String>(
    'rumah_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _tugasIdMeta = const VerificationMeta(
    'tugasId',
  );
  @override
  late final GeneratedColumn<String> tugasId = GeneratedColumn<String>(
    'tugas_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _milikSayaMeta = const VerificationMeta(
    'milikSaya',
  );
  @override
  late final GeneratedColumn<bool> milikSaya = GeneratedColumn<bool>(
    'milik_saya',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("milik_saya" IN (0, 1))',
    ),
  );
  static const VerificationMeta _nominalTagihanMeta = const VerificationMeta(
    'nominalTagihan',
  );
  @override
  late final GeneratedColumn<int> nominalTagihan = GeneratedColumn<int>(
    'nominal_tagihan',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _nominalDiterimaMeta = const VerificationMeta(
    'nominalDiterima',
  );
  @override
  late final GeneratedColumn<int> nominalDiterima = GeneratedColumn<int>(
    'nominal_diterima',
    aliasedName,
    true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _statusMeta = const VerificationMeta('status');
  @override
  late final GeneratedColumn<String> status = GeneratedColumn<String>(
    'status',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _metodeInputMeta = const VerificationMeta(
    'metodeInput',
  );
  @override
  late final GeneratedColumn<String> metodeInput = GeneratedColumn<String>(
    'metode_input',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _qrTokenMeta = const VerificationMeta(
    'qrToken',
  );
  @override
  late final GeneratedColumn<String> qrToken = GeneratedColumn<String>(
    'qr_token',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _catatanMeta = const VerificationMeta(
    'catatan',
  );
  @override
  late final GeneratedColumn<String> catatan = GeneratedColumn<String>(
    'catatan',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _dicatatAtPerangkatMeta =
      const VerificationMeta('dicatatAtPerangkat');
  @override
  late final GeneratedColumn<DateTime> dicatatAtPerangkat =
      GeneratedColumn<DateTime>(
        'dicatat_at_perangkat',
        aliasedName,
        true,
        type: DriftSqlType.dateTime,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _versiMeta = const VerificationMeta('versi');
  @override
  late final GeneratedColumn<int> versi = GeneratedColumn<int>(
    'versi',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(1),
  );
  static const VerificationMeta _statusDataMeta = const VerificationMeta(
    'statusData',
  );
  @override
  late final GeneratedColumn<String> statusData = GeneratedColumn<String>(
    'status_data',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant('aktif'),
  );
  static const VerificationMeta _alasanBatalMeta = const VerificationMeta(
    'alasanBatal',
  );
  @override
  late final GeneratedColumn<String> alasanBatal = GeneratedColumn<String>(
    'alasan_batal',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _statusSyncMeta = const VerificationMeta(
    'statusSync',
  );
  @override
  late final GeneratedColumn<String> statusSync = GeneratedColumn<String>(
    'status_sync',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
    defaultValue: const Constant('terkirim'),
  );
  static const VerificationMeta _kodeSyncMeta = const VerificationMeta(
    'kodeSync',
  );
  @override
  late final GeneratedColumn<String> kodeSync = GeneratedColumn<String>(
    'kode_sync',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _pesanSyncMeta = const VerificationMeta(
    'pesanSync',
  );
  @override
  late final GeneratedColumn<String> pesanSync = GeneratedColumn<String>(
    'pesan_sync',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _pernahTerkirimMeta = const VerificationMeta(
    'pernahTerkirim',
  );
  @override
  late final GeneratedColumn<bool> pernahTerkirim = GeneratedColumn<bool>(
    'pernah_terkirim',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("pernah_terkirim" IN (0, 1))',
    ),
    defaultValue: const Constant(false),
  );
  static const VerificationMeta _diubahLokalAtMeta = const VerificationMeta(
    'diubahLokalAt',
  );
  @override
  late final GeneratedColumn<DateTime> diubahLokalAt =
      GeneratedColumn<DateTime>(
        'diubah_lokal_at',
        aliasedName,
        true,
        type: DriftSqlType.dateTime,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _petugasKodeMeta = const VerificationMeta(
    'petugasKode',
  );
  @override
  late final GeneratedColumn<String> petugasKode = GeneratedColumn<String>(
    'petugas_kode',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _petugasNamaMeta = const VerificationMeta(
    'petugasNama',
  );
  @override
  late final GeneratedColumn<String> petugasNama = GeneratedColumn<String>(
    'petugas_nama',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    periodeId,
    rumahId,
    tugasId,
    milikSaya,
    nominalTagihan,
    nominalDiterima,
    status,
    metodeInput,
    qrToken,
    catatan,
    dicatatAtPerangkat,
    versi,
    statusData,
    alasanBatal,
    statusSync,
    kodeSync,
    pesanSync,
    pernahTerkirim,
    diubahLokalAt,
    petugasKode,
    petugasNama,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'pencatatan_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<PencatatanLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    } else if (isInserting) {
      context.missing(_idMeta);
    }
    if (data.containsKey('periode_id')) {
      context.handle(
        _periodeIdMeta,
        periodeId.isAcceptableOrUnknown(data['periode_id']!, _periodeIdMeta),
      );
    } else if (isInserting) {
      context.missing(_periodeIdMeta);
    }
    if (data.containsKey('rumah_id')) {
      context.handle(
        _rumahIdMeta,
        rumahId.isAcceptableOrUnknown(data['rumah_id']!, _rumahIdMeta),
      );
    } else if (isInserting) {
      context.missing(_rumahIdMeta);
    }
    if (data.containsKey('tugas_id')) {
      context.handle(
        _tugasIdMeta,
        tugasId.isAcceptableOrUnknown(data['tugas_id']!, _tugasIdMeta),
      );
    }
    if (data.containsKey('milik_saya')) {
      context.handle(
        _milikSayaMeta,
        milikSaya.isAcceptableOrUnknown(data['milik_saya']!, _milikSayaMeta),
      );
    } else if (isInserting) {
      context.missing(_milikSayaMeta);
    }
    if (data.containsKey('nominal_tagihan')) {
      context.handle(
        _nominalTagihanMeta,
        nominalTagihan.isAcceptableOrUnknown(
          data['nominal_tagihan']!,
          _nominalTagihanMeta,
        ),
      );
    }
    if (data.containsKey('nominal_diterima')) {
      context.handle(
        _nominalDiterimaMeta,
        nominalDiterima.isAcceptableOrUnknown(
          data['nominal_diterima']!,
          _nominalDiterimaMeta,
        ),
      );
    }
    if (data.containsKey('status')) {
      context.handle(
        _statusMeta,
        status.isAcceptableOrUnknown(data['status']!, _statusMeta),
      );
    }
    if (data.containsKey('metode_input')) {
      context.handle(
        _metodeInputMeta,
        metodeInput.isAcceptableOrUnknown(
          data['metode_input']!,
          _metodeInputMeta,
        ),
      );
    }
    if (data.containsKey('qr_token')) {
      context.handle(
        _qrTokenMeta,
        qrToken.isAcceptableOrUnknown(data['qr_token']!, _qrTokenMeta),
      );
    }
    if (data.containsKey('catatan')) {
      context.handle(
        _catatanMeta,
        catatan.isAcceptableOrUnknown(data['catatan']!, _catatanMeta),
      );
    }
    if (data.containsKey('dicatat_at_perangkat')) {
      context.handle(
        _dicatatAtPerangkatMeta,
        dicatatAtPerangkat.isAcceptableOrUnknown(
          data['dicatat_at_perangkat']!,
          _dicatatAtPerangkatMeta,
        ),
      );
    }
    if (data.containsKey('versi')) {
      context.handle(
        _versiMeta,
        versi.isAcceptableOrUnknown(data['versi']!, _versiMeta),
      );
    }
    if (data.containsKey('status_data')) {
      context.handle(
        _statusDataMeta,
        statusData.isAcceptableOrUnknown(data['status_data']!, _statusDataMeta),
      );
    }
    if (data.containsKey('alasan_batal')) {
      context.handle(
        _alasanBatalMeta,
        alasanBatal.isAcceptableOrUnknown(
          data['alasan_batal']!,
          _alasanBatalMeta,
        ),
      );
    }
    if (data.containsKey('status_sync')) {
      context.handle(
        _statusSyncMeta,
        statusSync.isAcceptableOrUnknown(data['status_sync']!, _statusSyncMeta),
      );
    }
    if (data.containsKey('kode_sync')) {
      context.handle(
        _kodeSyncMeta,
        kodeSync.isAcceptableOrUnknown(data['kode_sync']!, _kodeSyncMeta),
      );
    }
    if (data.containsKey('pesan_sync')) {
      context.handle(
        _pesanSyncMeta,
        pesanSync.isAcceptableOrUnknown(data['pesan_sync']!, _pesanSyncMeta),
      );
    }
    if (data.containsKey('pernah_terkirim')) {
      context.handle(
        _pernahTerkirimMeta,
        pernahTerkirim.isAcceptableOrUnknown(
          data['pernah_terkirim']!,
          _pernahTerkirimMeta,
        ),
      );
    }
    if (data.containsKey('diubah_lokal_at')) {
      context.handle(
        _diubahLokalAtMeta,
        diubahLokalAt.isAcceptableOrUnknown(
          data['diubah_lokal_at']!,
          _diubahLokalAtMeta,
        ),
      );
    }
    if (data.containsKey('petugas_kode')) {
      context.handle(
        _petugasKodeMeta,
        petugasKode.isAcceptableOrUnknown(
          data['petugas_kode']!,
          _petugasKodeMeta,
        ),
      );
    }
    if (data.containsKey('petugas_nama')) {
      context.handle(
        _petugasNamaMeta,
        petugasNama.isAcceptableOrUnknown(
          data['petugas_nama']!,
          _petugasNamaMeta,
        ),
      );
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  PencatatanLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return PencatatanLokalData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}id'],
      )!,
      periodeId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}periode_id'],
      )!,
      rumahId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}rumah_id'],
      )!,
      tugasId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tugas_id'],
      ),
      milikSaya: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}milik_saya'],
      )!,
      nominalTagihan: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}nominal_tagihan'],
      ),
      nominalDiterima: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}nominal_diterima'],
      ),
      status: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status'],
      ),
      metodeInput: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}metode_input'],
      ),
      qrToken: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}qr_token'],
      ),
      catatan: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}catatan'],
      ),
      dicatatAtPerangkat: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}dicatat_at_perangkat'],
      ),
      versi: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}versi'],
      )!,
      statusData: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status_data'],
      )!,
      alasanBatal: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}alasan_batal'],
      ),
      statusSync: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}status_sync'],
      )!,
      kodeSync: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}kode_sync'],
      ),
      pesanSync: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}pesan_sync'],
      ),
      pernahTerkirim: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}pernah_terkirim'],
      )!,
      diubahLokalAt: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}diubah_lokal_at'],
      ),
      petugasKode: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}petugas_kode'],
      ),
      petugasNama: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}petugas_nama'],
      ),
    );
  }

  @override
  $PencatatanLokalTable createAlias(String alias) {
    return $PencatatanLokalTable(attachedDatabase, alias);
  }
}

class PencatatanLokalData extends DataClass
    implements Insertable<PencatatanLokalData> {
  final String id;
  final String periodeId;
  final String rumahId;
  final String? tugasId;
  final bool milikSaya;
  final int? nominalTagihan;
  final int? nominalDiterima;
  final String? status;
  final String? metodeInput;
  final String? qrToken;
  final String? catatan;
  final DateTime? dicatatAtPerangkat;
  final int versi;

  /// aktif | konflik | dibatalkan (status teknis dari server).
  final String statusData;
  final String? alasanBatal;

  /// tertunda | terkirim | konflik | ditolak (status sinkron di HP).
  final String statusSync;
  final String? kodeSync;
  final String? pesanSync;

  /// Pernah diterima server (versi mana pun). Pencatatan ditolak yang belum pernah diterima
  /// dianggap belum ada di server.
  final bool pernahTerkirim;
  final DateTime? diubahLokalAt;

  /// Pencatat untuk pencatatan milik petugas lain (`petugas_kode`/`petugas_nama` dari pull,
  /// K-36: "Ditarik oleh …"). Kosong untuk milik sendiri. Skema v3.
  final String? petugasKode;
  final String? petugasNama;
  const PencatatanLokalData({
    required this.id,
    required this.periodeId,
    required this.rumahId,
    this.tugasId,
    required this.milikSaya,
    this.nominalTagihan,
    this.nominalDiterima,
    this.status,
    this.metodeInput,
    this.qrToken,
    this.catatan,
    this.dicatatAtPerangkat,
    required this.versi,
    required this.statusData,
    this.alasanBatal,
    required this.statusSync,
    this.kodeSync,
    this.pesanSync,
    required this.pernahTerkirim,
    this.diubahLokalAt,
    this.petugasKode,
    this.petugasNama,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<String>(id);
    map['periode_id'] = Variable<String>(periodeId);
    map['rumah_id'] = Variable<String>(rumahId);
    if (!nullToAbsent || tugasId != null) {
      map['tugas_id'] = Variable<String>(tugasId);
    }
    map['milik_saya'] = Variable<bool>(milikSaya);
    if (!nullToAbsent || nominalTagihan != null) {
      map['nominal_tagihan'] = Variable<int>(nominalTagihan);
    }
    if (!nullToAbsent || nominalDiterima != null) {
      map['nominal_diterima'] = Variable<int>(nominalDiterima);
    }
    if (!nullToAbsent || status != null) {
      map['status'] = Variable<String>(status);
    }
    if (!nullToAbsent || metodeInput != null) {
      map['metode_input'] = Variable<String>(metodeInput);
    }
    if (!nullToAbsent || qrToken != null) {
      map['qr_token'] = Variable<String>(qrToken);
    }
    if (!nullToAbsent || catatan != null) {
      map['catatan'] = Variable<String>(catatan);
    }
    if (!nullToAbsent || dicatatAtPerangkat != null) {
      map['dicatat_at_perangkat'] = Variable<DateTime>(dicatatAtPerangkat);
    }
    map['versi'] = Variable<int>(versi);
    map['status_data'] = Variable<String>(statusData);
    if (!nullToAbsent || alasanBatal != null) {
      map['alasan_batal'] = Variable<String>(alasanBatal);
    }
    map['status_sync'] = Variable<String>(statusSync);
    if (!nullToAbsent || kodeSync != null) {
      map['kode_sync'] = Variable<String>(kodeSync);
    }
    if (!nullToAbsent || pesanSync != null) {
      map['pesan_sync'] = Variable<String>(pesanSync);
    }
    map['pernah_terkirim'] = Variable<bool>(pernahTerkirim);
    if (!nullToAbsent || diubahLokalAt != null) {
      map['diubah_lokal_at'] = Variable<DateTime>(diubahLokalAt);
    }
    if (!nullToAbsent || petugasKode != null) {
      map['petugas_kode'] = Variable<String>(petugasKode);
    }
    if (!nullToAbsent || petugasNama != null) {
      map['petugas_nama'] = Variable<String>(petugasNama);
    }
    return map;
  }

  PencatatanLokalCompanion toCompanion(bool nullToAbsent) {
    return PencatatanLokalCompanion(
      id: Value(id),
      periodeId: Value(periodeId),
      rumahId: Value(rumahId),
      tugasId: tugasId == null && nullToAbsent
          ? const Value.absent()
          : Value(tugasId),
      milikSaya: Value(milikSaya),
      nominalTagihan: nominalTagihan == null && nullToAbsent
          ? const Value.absent()
          : Value(nominalTagihan),
      nominalDiterima: nominalDiterima == null && nullToAbsent
          ? const Value.absent()
          : Value(nominalDiterima),
      status: status == null && nullToAbsent
          ? const Value.absent()
          : Value(status),
      metodeInput: metodeInput == null && nullToAbsent
          ? const Value.absent()
          : Value(metodeInput),
      qrToken: qrToken == null && nullToAbsent
          ? const Value.absent()
          : Value(qrToken),
      catatan: catatan == null && nullToAbsent
          ? const Value.absent()
          : Value(catatan),
      dicatatAtPerangkat: dicatatAtPerangkat == null && nullToAbsent
          ? const Value.absent()
          : Value(dicatatAtPerangkat),
      versi: Value(versi),
      statusData: Value(statusData),
      alasanBatal: alasanBatal == null && nullToAbsent
          ? const Value.absent()
          : Value(alasanBatal),
      statusSync: Value(statusSync),
      kodeSync: kodeSync == null && nullToAbsent
          ? const Value.absent()
          : Value(kodeSync),
      pesanSync: pesanSync == null && nullToAbsent
          ? const Value.absent()
          : Value(pesanSync),
      pernahTerkirim: Value(pernahTerkirim),
      diubahLokalAt: diubahLokalAt == null && nullToAbsent
          ? const Value.absent()
          : Value(diubahLokalAt),
      petugasKode: petugasKode == null && nullToAbsent
          ? const Value.absent()
          : Value(petugasKode),
      petugasNama: petugasNama == null && nullToAbsent
          ? const Value.absent()
          : Value(petugasNama),
    );
  }

  factory PencatatanLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return PencatatanLokalData(
      id: serializer.fromJson<String>(json['id']),
      periodeId: serializer.fromJson<String>(json['periodeId']),
      rumahId: serializer.fromJson<String>(json['rumahId']),
      tugasId: serializer.fromJson<String?>(json['tugasId']),
      milikSaya: serializer.fromJson<bool>(json['milikSaya']),
      nominalTagihan: serializer.fromJson<int?>(json['nominalTagihan']),
      nominalDiterima: serializer.fromJson<int?>(json['nominalDiterima']),
      status: serializer.fromJson<String?>(json['status']),
      metodeInput: serializer.fromJson<String?>(json['metodeInput']),
      qrToken: serializer.fromJson<String?>(json['qrToken']),
      catatan: serializer.fromJson<String?>(json['catatan']),
      dicatatAtPerangkat: serializer.fromJson<DateTime?>(
        json['dicatatAtPerangkat'],
      ),
      versi: serializer.fromJson<int>(json['versi']),
      statusData: serializer.fromJson<String>(json['statusData']),
      alasanBatal: serializer.fromJson<String?>(json['alasanBatal']),
      statusSync: serializer.fromJson<String>(json['statusSync']),
      kodeSync: serializer.fromJson<String?>(json['kodeSync']),
      pesanSync: serializer.fromJson<String?>(json['pesanSync']),
      pernahTerkirim: serializer.fromJson<bool>(json['pernahTerkirim']),
      diubahLokalAt: serializer.fromJson<DateTime?>(json['diubahLokalAt']),
      petugasKode: serializer.fromJson<String?>(json['petugasKode']),
      petugasNama: serializer.fromJson<String?>(json['petugasNama']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<String>(id),
      'periodeId': serializer.toJson<String>(periodeId),
      'rumahId': serializer.toJson<String>(rumahId),
      'tugasId': serializer.toJson<String?>(tugasId),
      'milikSaya': serializer.toJson<bool>(milikSaya),
      'nominalTagihan': serializer.toJson<int?>(nominalTagihan),
      'nominalDiterima': serializer.toJson<int?>(nominalDiterima),
      'status': serializer.toJson<String?>(status),
      'metodeInput': serializer.toJson<String?>(metodeInput),
      'qrToken': serializer.toJson<String?>(qrToken),
      'catatan': serializer.toJson<String?>(catatan),
      'dicatatAtPerangkat': serializer.toJson<DateTime?>(dicatatAtPerangkat),
      'versi': serializer.toJson<int>(versi),
      'statusData': serializer.toJson<String>(statusData),
      'alasanBatal': serializer.toJson<String?>(alasanBatal),
      'statusSync': serializer.toJson<String>(statusSync),
      'kodeSync': serializer.toJson<String?>(kodeSync),
      'pesanSync': serializer.toJson<String?>(pesanSync),
      'pernahTerkirim': serializer.toJson<bool>(pernahTerkirim),
      'diubahLokalAt': serializer.toJson<DateTime?>(diubahLokalAt),
      'petugasKode': serializer.toJson<String?>(petugasKode),
      'petugasNama': serializer.toJson<String?>(petugasNama),
    };
  }

  PencatatanLokalData copyWith({
    String? id,
    String? periodeId,
    String? rumahId,
    Value<String?> tugasId = const Value.absent(),
    bool? milikSaya,
    Value<int?> nominalTagihan = const Value.absent(),
    Value<int?> nominalDiterima = const Value.absent(),
    Value<String?> status = const Value.absent(),
    Value<String?> metodeInput = const Value.absent(),
    Value<String?> qrToken = const Value.absent(),
    Value<String?> catatan = const Value.absent(),
    Value<DateTime?> dicatatAtPerangkat = const Value.absent(),
    int? versi,
    String? statusData,
    Value<String?> alasanBatal = const Value.absent(),
    String? statusSync,
    Value<String?> kodeSync = const Value.absent(),
    Value<String?> pesanSync = const Value.absent(),
    bool? pernahTerkirim,
    Value<DateTime?> diubahLokalAt = const Value.absent(),
    Value<String?> petugasKode = const Value.absent(),
    Value<String?> petugasNama = const Value.absent(),
  }) => PencatatanLokalData(
    id: id ?? this.id,
    periodeId: periodeId ?? this.periodeId,
    rumahId: rumahId ?? this.rumahId,
    tugasId: tugasId.present ? tugasId.value : this.tugasId,
    milikSaya: milikSaya ?? this.milikSaya,
    nominalTagihan: nominalTagihan.present
        ? nominalTagihan.value
        : this.nominalTagihan,
    nominalDiterima: nominalDiterima.present
        ? nominalDiterima.value
        : this.nominalDiterima,
    status: status.present ? status.value : this.status,
    metodeInput: metodeInput.present ? metodeInput.value : this.metodeInput,
    qrToken: qrToken.present ? qrToken.value : this.qrToken,
    catatan: catatan.present ? catatan.value : this.catatan,
    dicatatAtPerangkat: dicatatAtPerangkat.present
        ? dicatatAtPerangkat.value
        : this.dicatatAtPerangkat,
    versi: versi ?? this.versi,
    statusData: statusData ?? this.statusData,
    alasanBatal: alasanBatal.present ? alasanBatal.value : this.alasanBatal,
    statusSync: statusSync ?? this.statusSync,
    kodeSync: kodeSync.present ? kodeSync.value : this.kodeSync,
    pesanSync: pesanSync.present ? pesanSync.value : this.pesanSync,
    pernahTerkirim: pernahTerkirim ?? this.pernahTerkirim,
    diubahLokalAt: diubahLokalAt.present
        ? diubahLokalAt.value
        : this.diubahLokalAt,
    petugasKode: petugasKode.present ? petugasKode.value : this.petugasKode,
    petugasNama: petugasNama.present ? petugasNama.value : this.petugasNama,
  );
  PencatatanLokalData copyWithCompanion(PencatatanLokalCompanion data) {
    return PencatatanLokalData(
      id: data.id.present ? data.id.value : this.id,
      periodeId: data.periodeId.present ? data.periodeId.value : this.periodeId,
      rumahId: data.rumahId.present ? data.rumahId.value : this.rumahId,
      tugasId: data.tugasId.present ? data.tugasId.value : this.tugasId,
      milikSaya: data.milikSaya.present ? data.milikSaya.value : this.milikSaya,
      nominalTagihan: data.nominalTagihan.present
          ? data.nominalTagihan.value
          : this.nominalTagihan,
      nominalDiterima: data.nominalDiterima.present
          ? data.nominalDiterima.value
          : this.nominalDiterima,
      status: data.status.present ? data.status.value : this.status,
      metodeInput: data.metodeInput.present
          ? data.metodeInput.value
          : this.metodeInput,
      qrToken: data.qrToken.present ? data.qrToken.value : this.qrToken,
      catatan: data.catatan.present ? data.catatan.value : this.catatan,
      dicatatAtPerangkat: data.dicatatAtPerangkat.present
          ? data.dicatatAtPerangkat.value
          : this.dicatatAtPerangkat,
      versi: data.versi.present ? data.versi.value : this.versi,
      statusData: data.statusData.present
          ? data.statusData.value
          : this.statusData,
      alasanBatal: data.alasanBatal.present
          ? data.alasanBatal.value
          : this.alasanBatal,
      statusSync: data.statusSync.present
          ? data.statusSync.value
          : this.statusSync,
      kodeSync: data.kodeSync.present ? data.kodeSync.value : this.kodeSync,
      pesanSync: data.pesanSync.present ? data.pesanSync.value : this.pesanSync,
      pernahTerkirim: data.pernahTerkirim.present
          ? data.pernahTerkirim.value
          : this.pernahTerkirim,
      diubahLokalAt: data.diubahLokalAt.present
          ? data.diubahLokalAt.value
          : this.diubahLokalAt,
      petugasKode: data.petugasKode.present
          ? data.petugasKode.value
          : this.petugasKode,
      petugasNama: data.petugasNama.present
          ? data.petugasNama.value
          : this.petugasNama,
    );
  }

  @override
  String toString() {
    return (StringBuffer('PencatatanLokalData(')
          ..write('id: $id, ')
          ..write('periodeId: $periodeId, ')
          ..write('rumahId: $rumahId, ')
          ..write('tugasId: $tugasId, ')
          ..write('milikSaya: $milikSaya, ')
          ..write('nominalTagihan: $nominalTagihan, ')
          ..write('nominalDiterima: $nominalDiterima, ')
          ..write('status: $status, ')
          ..write('metodeInput: $metodeInput, ')
          ..write('qrToken: $qrToken, ')
          ..write('catatan: $catatan, ')
          ..write('dicatatAtPerangkat: $dicatatAtPerangkat, ')
          ..write('versi: $versi, ')
          ..write('statusData: $statusData, ')
          ..write('alasanBatal: $alasanBatal, ')
          ..write('statusSync: $statusSync, ')
          ..write('kodeSync: $kodeSync, ')
          ..write('pesanSync: $pesanSync, ')
          ..write('pernahTerkirim: $pernahTerkirim, ')
          ..write('diubahLokalAt: $diubahLokalAt, ')
          ..write('petugasKode: $petugasKode, ')
          ..write('petugasNama: $petugasNama')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hashAll([
    id,
    periodeId,
    rumahId,
    tugasId,
    milikSaya,
    nominalTagihan,
    nominalDiterima,
    status,
    metodeInput,
    qrToken,
    catatan,
    dicatatAtPerangkat,
    versi,
    statusData,
    alasanBatal,
    statusSync,
    kodeSync,
    pesanSync,
    pernahTerkirim,
    diubahLokalAt,
    petugasKode,
    petugasNama,
  ]);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PencatatanLokalData &&
          other.id == this.id &&
          other.periodeId == this.periodeId &&
          other.rumahId == this.rumahId &&
          other.tugasId == this.tugasId &&
          other.milikSaya == this.milikSaya &&
          other.nominalTagihan == this.nominalTagihan &&
          other.nominalDiterima == this.nominalDiterima &&
          other.status == this.status &&
          other.metodeInput == this.metodeInput &&
          other.qrToken == this.qrToken &&
          other.catatan == this.catatan &&
          other.dicatatAtPerangkat == this.dicatatAtPerangkat &&
          other.versi == this.versi &&
          other.statusData == this.statusData &&
          other.alasanBatal == this.alasanBatal &&
          other.statusSync == this.statusSync &&
          other.kodeSync == this.kodeSync &&
          other.pesanSync == this.pesanSync &&
          other.pernahTerkirim == this.pernahTerkirim &&
          other.diubahLokalAt == this.diubahLokalAt &&
          other.petugasKode == this.petugasKode &&
          other.petugasNama == this.petugasNama);
}

class PencatatanLokalCompanion extends UpdateCompanion<PencatatanLokalData> {
  final Value<String> id;
  final Value<String> periodeId;
  final Value<String> rumahId;
  final Value<String?> tugasId;
  final Value<bool> milikSaya;
  final Value<int?> nominalTagihan;
  final Value<int?> nominalDiterima;
  final Value<String?> status;
  final Value<String?> metodeInput;
  final Value<String?> qrToken;
  final Value<String?> catatan;
  final Value<DateTime?> dicatatAtPerangkat;
  final Value<int> versi;
  final Value<String> statusData;
  final Value<String?> alasanBatal;
  final Value<String> statusSync;
  final Value<String?> kodeSync;
  final Value<String?> pesanSync;
  final Value<bool> pernahTerkirim;
  final Value<DateTime?> diubahLokalAt;
  final Value<String?> petugasKode;
  final Value<String?> petugasNama;
  final Value<int> rowid;
  const PencatatanLokalCompanion({
    this.id = const Value.absent(),
    this.periodeId = const Value.absent(),
    this.rumahId = const Value.absent(),
    this.tugasId = const Value.absent(),
    this.milikSaya = const Value.absent(),
    this.nominalTagihan = const Value.absent(),
    this.nominalDiterima = const Value.absent(),
    this.status = const Value.absent(),
    this.metodeInput = const Value.absent(),
    this.qrToken = const Value.absent(),
    this.catatan = const Value.absent(),
    this.dicatatAtPerangkat = const Value.absent(),
    this.versi = const Value.absent(),
    this.statusData = const Value.absent(),
    this.alasanBatal = const Value.absent(),
    this.statusSync = const Value.absent(),
    this.kodeSync = const Value.absent(),
    this.pesanSync = const Value.absent(),
    this.pernahTerkirim = const Value.absent(),
    this.diubahLokalAt = const Value.absent(),
    this.petugasKode = const Value.absent(),
    this.petugasNama = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  PencatatanLokalCompanion.insert({
    required String id,
    required String periodeId,
    required String rumahId,
    this.tugasId = const Value.absent(),
    required bool milikSaya,
    this.nominalTagihan = const Value.absent(),
    this.nominalDiterima = const Value.absent(),
    this.status = const Value.absent(),
    this.metodeInput = const Value.absent(),
    this.qrToken = const Value.absent(),
    this.catatan = const Value.absent(),
    this.dicatatAtPerangkat = const Value.absent(),
    this.versi = const Value.absent(),
    this.statusData = const Value.absent(),
    this.alasanBatal = const Value.absent(),
    this.statusSync = const Value.absent(),
    this.kodeSync = const Value.absent(),
    this.pesanSync = const Value.absent(),
    this.pernahTerkirim = const Value.absent(),
    this.diubahLokalAt = const Value.absent(),
    this.petugasKode = const Value.absent(),
    this.petugasNama = const Value.absent(),
    this.rowid = const Value.absent(),
  }) : id = Value(id),
       periodeId = Value(periodeId),
       rumahId = Value(rumahId),
       milikSaya = Value(milikSaya);
  static Insertable<PencatatanLokalData> custom({
    Expression<String>? id,
    Expression<String>? periodeId,
    Expression<String>? rumahId,
    Expression<String>? tugasId,
    Expression<bool>? milikSaya,
    Expression<int>? nominalTagihan,
    Expression<int>? nominalDiterima,
    Expression<String>? status,
    Expression<String>? metodeInput,
    Expression<String>? qrToken,
    Expression<String>? catatan,
    Expression<DateTime>? dicatatAtPerangkat,
    Expression<int>? versi,
    Expression<String>? statusData,
    Expression<String>? alasanBatal,
    Expression<String>? statusSync,
    Expression<String>? kodeSync,
    Expression<String>? pesanSync,
    Expression<bool>? pernahTerkirim,
    Expression<DateTime>? diubahLokalAt,
    Expression<String>? petugasKode,
    Expression<String>? petugasNama,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (periodeId != null) 'periode_id': periodeId,
      if (rumahId != null) 'rumah_id': rumahId,
      if (tugasId != null) 'tugas_id': tugasId,
      if (milikSaya != null) 'milik_saya': milikSaya,
      if (nominalTagihan != null) 'nominal_tagihan': nominalTagihan,
      if (nominalDiterima != null) 'nominal_diterima': nominalDiterima,
      if (status != null) 'status': status,
      if (metodeInput != null) 'metode_input': metodeInput,
      if (qrToken != null) 'qr_token': qrToken,
      if (catatan != null) 'catatan': catatan,
      if (dicatatAtPerangkat != null)
        'dicatat_at_perangkat': dicatatAtPerangkat,
      if (versi != null) 'versi': versi,
      if (statusData != null) 'status_data': statusData,
      if (alasanBatal != null) 'alasan_batal': alasanBatal,
      if (statusSync != null) 'status_sync': statusSync,
      if (kodeSync != null) 'kode_sync': kodeSync,
      if (pesanSync != null) 'pesan_sync': pesanSync,
      if (pernahTerkirim != null) 'pernah_terkirim': pernahTerkirim,
      if (diubahLokalAt != null) 'diubah_lokal_at': diubahLokalAt,
      if (petugasKode != null) 'petugas_kode': petugasKode,
      if (petugasNama != null) 'petugas_nama': petugasNama,
      if (rowid != null) 'rowid': rowid,
    });
  }

  PencatatanLokalCompanion copyWith({
    Value<String>? id,
    Value<String>? periodeId,
    Value<String>? rumahId,
    Value<String?>? tugasId,
    Value<bool>? milikSaya,
    Value<int?>? nominalTagihan,
    Value<int?>? nominalDiterima,
    Value<String?>? status,
    Value<String?>? metodeInput,
    Value<String?>? qrToken,
    Value<String?>? catatan,
    Value<DateTime?>? dicatatAtPerangkat,
    Value<int>? versi,
    Value<String>? statusData,
    Value<String?>? alasanBatal,
    Value<String>? statusSync,
    Value<String?>? kodeSync,
    Value<String?>? pesanSync,
    Value<bool>? pernahTerkirim,
    Value<DateTime?>? diubahLokalAt,
    Value<String?>? petugasKode,
    Value<String?>? petugasNama,
    Value<int>? rowid,
  }) {
    return PencatatanLokalCompanion(
      id: id ?? this.id,
      periodeId: periodeId ?? this.periodeId,
      rumahId: rumahId ?? this.rumahId,
      tugasId: tugasId ?? this.tugasId,
      milikSaya: milikSaya ?? this.milikSaya,
      nominalTagihan: nominalTagihan ?? this.nominalTagihan,
      nominalDiterima: nominalDiterima ?? this.nominalDiterima,
      status: status ?? this.status,
      metodeInput: metodeInput ?? this.metodeInput,
      qrToken: qrToken ?? this.qrToken,
      catatan: catatan ?? this.catatan,
      dicatatAtPerangkat: dicatatAtPerangkat ?? this.dicatatAtPerangkat,
      versi: versi ?? this.versi,
      statusData: statusData ?? this.statusData,
      alasanBatal: alasanBatal ?? this.alasanBatal,
      statusSync: statusSync ?? this.statusSync,
      kodeSync: kodeSync ?? this.kodeSync,
      pesanSync: pesanSync ?? this.pesanSync,
      pernahTerkirim: pernahTerkirim ?? this.pernahTerkirim,
      diubahLokalAt: diubahLokalAt ?? this.diubahLokalAt,
      petugasKode: petugasKode ?? this.petugasKode,
      petugasNama: petugasNama ?? this.petugasNama,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<String>(id.value);
    }
    if (periodeId.present) {
      map['periode_id'] = Variable<String>(periodeId.value);
    }
    if (rumahId.present) {
      map['rumah_id'] = Variable<String>(rumahId.value);
    }
    if (tugasId.present) {
      map['tugas_id'] = Variable<String>(tugasId.value);
    }
    if (milikSaya.present) {
      map['milik_saya'] = Variable<bool>(milikSaya.value);
    }
    if (nominalTagihan.present) {
      map['nominal_tagihan'] = Variable<int>(nominalTagihan.value);
    }
    if (nominalDiterima.present) {
      map['nominal_diterima'] = Variable<int>(nominalDiterima.value);
    }
    if (status.present) {
      map['status'] = Variable<String>(status.value);
    }
    if (metodeInput.present) {
      map['metode_input'] = Variable<String>(metodeInput.value);
    }
    if (qrToken.present) {
      map['qr_token'] = Variable<String>(qrToken.value);
    }
    if (catatan.present) {
      map['catatan'] = Variable<String>(catatan.value);
    }
    if (dicatatAtPerangkat.present) {
      map['dicatat_at_perangkat'] = Variable<DateTime>(
        dicatatAtPerangkat.value,
      );
    }
    if (versi.present) {
      map['versi'] = Variable<int>(versi.value);
    }
    if (statusData.present) {
      map['status_data'] = Variable<String>(statusData.value);
    }
    if (alasanBatal.present) {
      map['alasan_batal'] = Variable<String>(alasanBatal.value);
    }
    if (statusSync.present) {
      map['status_sync'] = Variable<String>(statusSync.value);
    }
    if (kodeSync.present) {
      map['kode_sync'] = Variable<String>(kodeSync.value);
    }
    if (pesanSync.present) {
      map['pesan_sync'] = Variable<String>(pesanSync.value);
    }
    if (pernahTerkirim.present) {
      map['pernah_terkirim'] = Variable<bool>(pernahTerkirim.value);
    }
    if (diubahLokalAt.present) {
      map['diubah_lokal_at'] = Variable<DateTime>(diubahLokalAt.value);
    }
    if (petugasKode.present) {
      map['petugas_kode'] = Variable<String>(petugasKode.value);
    }
    if (petugasNama.present) {
      map['petugas_nama'] = Variable<String>(petugasNama.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('PencatatanLokalCompanion(')
          ..write('id: $id, ')
          ..write('periodeId: $periodeId, ')
          ..write('rumahId: $rumahId, ')
          ..write('tugasId: $tugasId, ')
          ..write('milikSaya: $milikSaya, ')
          ..write('nominalTagihan: $nominalTagihan, ')
          ..write('nominalDiterima: $nominalDiterima, ')
          ..write('status: $status, ')
          ..write('metodeInput: $metodeInput, ')
          ..write('qrToken: $qrToken, ')
          ..write('catatan: $catatan, ')
          ..write('dicatatAtPerangkat: $dicatatAtPerangkat, ')
          ..write('versi: $versi, ')
          ..write('statusData: $statusData, ')
          ..write('alasanBatal: $alasanBatal, ')
          ..write('statusSync: $statusSync, ')
          ..write('kodeSync: $kodeSync, ')
          ..write('pesanSync: $pesanSync, ')
          ..write('pernahTerkirim: $pernahTerkirim, ')
          ..write('diubahLokalAt: $diubahLokalAt, ')
          ..write('petugasKode: $petugasKode, ')
          ..write('petugasNama: $petugasNama, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $OutboxTable extends Outbox with TableInfo<$OutboxTable, OutboxData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $OutboxTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _idMeta = const VerificationMeta('id');
  @override
  late final GeneratedColumn<int> id = GeneratedColumn<int>(
    'id',
    aliasedName,
    false,
    hasAutoIncrement: true,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'PRIMARY KEY AUTOINCREMENT',
    ),
  );
  static const VerificationMeta _jenisMeta = const VerificationMeta('jenis');
  @override
  late final GeneratedColumn<String> jenis = GeneratedColumn<String>(
    'jenis',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _entitasIdMeta = const VerificationMeta(
    'entitasId',
  );
  @override
  late final GeneratedColumn<String> entitasId = GeneratedColumn<String>(
    'entitas_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways('UNIQUE'),
  );
  static const VerificationMeta _versiMeta = const VerificationMeta('versi');
  @override
  late final GeneratedColumn<int> versi = GeneratedColumn<int>(
    'versi',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(1),
  );
  static const VerificationMeta _tugasIdMeta = const VerificationMeta(
    'tugasId',
  );
  @override
  late final GeneratedColumn<String> tugasId = GeneratedColumn<String>(
    'tugas_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _jadwalIdMeta = const VerificationMeta(
    'jadwalId',
  );
  @override
  late final GeneratedColumn<String> jadwalId = GeneratedColumn<String>(
    'jadwal_id',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _payloadMeta = const VerificationMeta(
    'payload',
  );
  @override
  late final GeneratedColumn<String> payload = GeneratedColumn<String>(
    'payload',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _percobaanMeta = const VerificationMeta(
    'percobaan',
  );
  @override
  late final GeneratedColumn<int> percobaan = GeneratedColumn<int>(
    'percobaan',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: false,
    defaultValue: const Constant(0),
  );
  static const VerificationMeta _errorTerakhirMeta = const VerificationMeta(
    'errorTerakhir',
  );
  @override
  late final GeneratedColumn<String> errorTerakhir = GeneratedColumn<String>(
    'error_terakhir',
    aliasedName,
    true,
    type: DriftSqlType.string,
    requiredDuringInsert: false,
  );
  static const VerificationMeta _cobaLagiSetelahMeta = const VerificationMeta(
    'cobaLagiSetelah',
  );
  @override
  late final GeneratedColumn<DateTime> cobaLagiSetelah =
      GeneratedColumn<DateTime>(
        'coba_lagi_setelah',
        aliasedName,
        true,
        type: DriftSqlType.dateTime,
        requiredDuringInsert: false,
      );
  static const VerificationMeta _dibuatAtMeta = const VerificationMeta(
    'dibuatAt',
  );
  @override
  late final GeneratedColumn<DateTime> dibuatAt = GeneratedColumn<DateTime>(
    'dibuat_at',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    id,
    jenis,
    entitasId,
    versi,
    tugasId,
    jadwalId,
    payload,
    percobaan,
    errorTerakhir,
    cobaLagiSetelah,
    dibuatAt,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'outbox';
  @override
  VerificationContext validateIntegrity(
    Insertable<OutboxData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('id')) {
      context.handle(_idMeta, id.isAcceptableOrUnknown(data['id']!, _idMeta));
    }
    if (data.containsKey('jenis')) {
      context.handle(
        _jenisMeta,
        jenis.isAcceptableOrUnknown(data['jenis']!, _jenisMeta),
      );
    } else if (isInserting) {
      context.missing(_jenisMeta);
    }
    if (data.containsKey('entitas_id')) {
      context.handle(
        _entitasIdMeta,
        entitasId.isAcceptableOrUnknown(data['entitas_id']!, _entitasIdMeta),
      );
    } else if (isInserting) {
      context.missing(_entitasIdMeta);
    }
    if (data.containsKey('versi')) {
      context.handle(
        _versiMeta,
        versi.isAcceptableOrUnknown(data['versi']!, _versiMeta),
      );
    }
    if (data.containsKey('tugas_id')) {
      context.handle(
        _tugasIdMeta,
        tugasId.isAcceptableOrUnknown(data['tugas_id']!, _tugasIdMeta),
      );
    }
    if (data.containsKey('jadwal_id')) {
      context.handle(
        _jadwalIdMeta,
        jadwalId.isAcceptableOrUnknown(data['jadwal_id']!, _jadwalIdMeta),
      );
    }
    if (data.containsKey('payload')) {
      context.handle(
        _payloadMeta,
        payload.isAcceptableOrUnknown(data['payload']!, _payloadMeta),
      );
    } else if (isInserting) {
      context.missing(_payloadMeta);
    }
    if (data.containsKey('percobaan')) {
      context.handle(
        _percobaanMeta,
        percobaan.isAcceptableOrUnknown(data['percobaan']!, _percobaanMeta),
      );
    }
    if (data.containsKey('error_terakhir')) {
      context.handle(
        _errorTerakhirMeta,
        errorTerakhir.isAcceptableOrUnknown(
          data['error_terakhir']!,
          _errorTerakhirMeta,
        ),
      );
    }
    if (data.containsKey('coba_lagi_setelah')) {
      context.handle(
        _cobaLagiSetelahMeta,
        cobaLagiSetelah.isAcceptableOrUnknown(
          data['coba_lagi_setelah']!,
          _cobaLagiSetelahMeta,
        ),
      );
    }
    if (data.containsKey('dibuat_at')) {
      context.handle(
        _dibuatAtMeta,
        dibuatAt.isAcceptableOrUnknown(data['dibuat_at']!, _dibuatAtMeta),
      );
    } else if (isInserting) {
      context.missing(_dibuatAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {id};
  @override
  OutboxData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return OutboxData(
      id: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}id'],
      )!,
      jenis: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jenis'],
      )!,
      entitasId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}entitas_id'],
      )!,
      versi: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}versi'],
      )!,
      tugasId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tugas_id'],
      ),
      jadwalId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}jadwal_id'],
      ),
      payload: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}payload'],
      )!,
      percobaan: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}percobaan'],
      )!,
      errorTerakhir: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}error_terakhir'],
      ),
      cobaLagiSetelah: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}coba_lagi_setelah'],
      ),
      dibuatAt: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}dibuat_at'],
      )!,
    );
  }

  @override
  $OutboxTable createAlias(String alias) {
    return $OutboxTable(attachedDatabase, alias);
  }
}

class OutboxData extends DataClass implements Insertable<OutboxData> {
  final int id;

  /// pencatatan | absensi
  final String jenis;
  final String entitasId;
  final int versi;
  final String? tugasId;
  final String? jadwalId;

  /// Item push lengkap (`{jenis, id, versi?, data}`) dalam JSON.
  final String payload;
  final int percobaan;
  final String? errorTerakhir;
  final DateTime? cobaLagiSetelah;
  final DateTime dibuatAt;
  const OutboxData({
    required this.id,
    required this.jenis,
    required this.entitasId,
    required this.versi,
    this.tugasId,
    this.jadwalId,
    required this.payload,
    required this.percobaan,
    this.errorTerakhir,
    this.cobaLagiSetelah,
    required this.dibuatAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['id'] = Variable<int>(id);
    map['jenis'] = Variable<String>(jenis);
    map['entitas_id'] = Variable<String>(entitasId);
    map['versi'] = Variable<int>(versi);
    if (!nullToAbsent || tugasId != null) {
      map['tugas_id'] = Variable<String>(tugasId);
    }
    if (!nullToAbsent || jadwalId != null) {
      map['jadwal_id'] = Variable<String>(jadwalId);
    }
    map['payload'] = Variable<String>(payload);
    map['percobaan'] = Variable<int>(percobaan);
    if (!nullToAbsent || errorTerakhir != null) {
      map['error_terakhir'] = Variable<String>(errorTerakhir);
    }
    if (!nullToAbsent || cobaLagiSetelah != null) {
      map['coba_lagi_setelah'] = Variable<DateTime>(cobaLagiSetelah);
    }
    map['dibuat_at'] = Variable<DateTime>(dibuatAt);
    return map;
  }

  OutboxCompanion toCompanion(bool nullToAbsent) {
    return OutboxCompanion(
      id: Value(id),
      jenis: Value(jenis),
      entitasId: Value(entitasId),
      versi: Value(versi),
      tugasId: tugasId == null && nullToAbsent
          ? const Value.absent()
          : Value(tugasId),
      jadwalId: jadwalId == null && nullToAbsent
          ? const Value.absent()
          : Value(jadwalId),
      payload: Value(payload),
      percobaan: Value(percobaan),
      errorTerakhir: errorTerakhir == null && nullToAbsent
          ? const Value.absent()
          : Value(errorTerakhir),
      cobaLagiSetelah: cobaLagiSetelah == null && nullToAbsent
          ? const Value.absent()
          : Value(cobaLagiSetelah),
      dibuatAt: Value(dibuatAt),
    );
  }

  factory OutboxData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return OutboxData(
      id: serializer.fromJson<int>(json['id']),
      jenis: serializer.fromJson<String>(json['jenis']),
      entitasId: serializer.fromJson<String>(json['entitasId']),
      versi: serializer.fromJson<int>(json['versi']),
      tugasId: serializer.fromJson<String?>(json['tugasId']),
      jadwalId: serializer.fromJson<String?>(json['jadwalId']),
      payload: serializer.fromJson<String>(json['payload']),
      percobaan: serializer.fromJson<int>(json['percobaan']),
      errorTerakhir: serializer.fromJson<String?>(json['errorTerakhir']),
      cobaLagiSetelah: serializer.fromJson<DateTime?>(json['cobaLagiSetelah']),
      dibuatAt: serializer.fromJson<DateTime>(json['dibuatAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'id': serializer.toJson<int>(id),
      'jenis': serializer.toJson<String>(jenis),
      'entitasId': serializer.toJson<String>(entitasId),
      'versi': serializer.toJson<int>(versi),
      'tugasId': serializer.toJson<String?>(tugasId),
      'jadwalId': serializer.toJson<String?>(jadwalId),
      'payload': serializer.toJson<String>(payload),
      'percobaan': serializer.toJson<int>(percobaan),
      'errorTerakhir': serializer.toJson<String?>(errorTerakhir),
      'cobaLagiSetelah': serializer.toJson<DateTime?>(cobaLagiSetelah),
      'dibuatAt': serializer.toJson<DateTime>(dibuatAt),
    };
  }

  OutboxData copyWith({
    int? id,
    String? jenis,
    String? entitasId,
    int? versi,
    Value<String?> tugasId = const Value.absent(),
    Value<String?> jadwalId = const Value.absent(),
    String? payload,
    int? percobaan,
    Value<String?> errorTerakhir = const Value.absent(),
    Value<DateTime?> cobaLagiSetelah = const Value.absent(),
    DateTime? dibuatAt,
  }) => OutboxData(
    id: id ?? this.id,
    jenis: jenis ?? this.jenis,
    entitasId: entitasId ?? this.entitasId,
    versi: versi ?? this.versi,
    tugasId: tugasId.present ? tugasId.value : this.tugasId,
    jadwalId: jadwalId.present ? jadwalId.value : this.jadwalId,
    payload: payload ?? this.payload,
    percobaan: percobaan ?? this.percobaan,
    errorTerakhir: errorTerakhir.present
        ? errorTerakhir.value
        : this.errorTerakhir,
    cobaLagiSetelah: cobaLagiSetelah.present
        ? cobaLagiSetelah.value
        : this.cobaLagiSetelah,
    dibuatAt: dibuatAt ?? this.dibuatAt,
  );
  OutboxData copyWithCompanion(OutboxCompanion data) {
    return OutboxData(
      id: data.id.present ? data.id.value : this.id,
      jenis: data.jenis.present ? data.jenis.value : this.jenis,
      entitasId: data.entitasId.present ? data.entitasId.value : this.entitasId,
      versi: data.versi.present ? data.versi.value : this.versi,
      tugasId: data.tugasId.present ? data.tugasId.value : this.tugasId,
      jadwalId: data.jadwalId.present ? data.jadwalId.value : this.jadwalId,
      payload: data.payload.present ? data.payload.value : this.payload,
      percobaan: data.percobaan.present ? data.percobaan.value : this.percobaan,
      errorTerakhir: data.errorTerakhir.present
          ? data.errorTerakhir.value
          : this.errorTerakhir,
      cobaLagiSetelah: data.cobaLagiSetelah.present
          ? data.cobaLagiSetelah.value
          : this.cobaLagiSetelah,
      dibuatAt: data.dibuatAt.present ? data.dibuatAt.value : this.dibuatAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('OutboxData(')
          ..write('id: $id, ')
          ..write('jenis: $jenis, ')
          ..write('entitasId: $entitasId, ')
          ..write('versi: $versi, ')
          ..write('tugasId: $tugasId, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('payload: $payload, ')
          ..write('percobaan: $percobaan, ')
          ..write('errorTerakhir: $errorTerakhir, ')
          ..write('cobaLagiSetelah: $cobaLagiSetelah, ')
          ..write('dibuatAt: $dibuatAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    id,
    jenis,
    entitasId,
    versi,
    tugasId,
    jadwalId,
    payload,
    percobaan,
    errorTerakhir,
    cobaLagiSetelah,
    dibuatAt,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OutboxData &&
          other.id == this.id &&
          other.jenis == this.jenis &&
          other.entitasId == this.entitasId &&
          other.versi == this.versi &&
          other.tugasId == this.tugasId &&
          other.jadwalId == this.jadwalId &&
          other.payload == this.payload &&
          other.percobaan == this.percobaan &&
          other.errorTerakhir == this.errorTerakhir &&
          other.cobaLagiSetelah == this.cobaLagiSetelah &&
          other.dibuatAt == this.dibuatAt);
}

class OutboxCompanion extends UpdateCompanion<OutboxData> {
  final Value<int> id;
  final Value<String> jenis;
  final Value<String> entitasId;
  final Value<int> versi;
  final Value<String?> tugasId;
  final Value<String?> jadwalId;
  final Value<String> payload;
  final Value<int> percobaan;
  final Value<String?> errorTerakhir;
  final Value<DateTime?> cobaLagiSetelah;
  final Value<DateTime> dibuatAt;
  const OutboxCompanion({
    this.id = const Value.absent(),
    this.jenis = const Value.absent(),
    this.entitasId = const Value.absent(),
    this.versi = const Value.absent(),
    this.tugasId = const Value.absent(),
    this.jadwalId = const Value.absent(),
    this.payload = const Value.absent(),
    this.percobaan = const Value.absent(),
    this.errorTerakhir = const Value.absent(),
    this.cobaLagiSetelah = const Value.absent(),
    this.dibuatAt = const Value.absent(),
  });
  OutboxCompanion.insert({
    this.id = const Value.absent(),
    required String jenis,
    required String entitasId,
    this.versi = const Value.absent(),
    this.tugasId = const Value.absent(),
    this.jadwalId = const Value.absent(),
    required String payload,
    this.percobaan = const Value.absent(),
    this.errorTerakhir = const Value.absent(),
    this.cobaLagiSetelah = const Value.absent(),
    required DateTime dibuatAt,
  }) : jenis = Value(jenis),
       entitasId = Value(entitasId),
       payload = Value(payload),
       dibuatAt = Value(dibuatAt);
  static Insertable<OutboxData> custom({
    Expression<int>? id,
    Expression<String>? jenis,
    Expression<String>? entitasId,
    Expression<int>? versi,
    Expression<String>? tugasId,
    Expression<String>? jadwalId,
    Expression<String>? payload,
    Expression<int>? percobaan,
    Expression<String>? errorTerakhir,
    Expression<DateTime>? cobaLagiSetelah,
    Expression<DateTime>? dibuatAt,
  }) {
    return RawValuesInsertable({
      if (id != null) 'id': id,
      if (jenis != null) 'jenis': jenis,
      if (entitasId != null) 'entitas_id': entitasId,
      if (versi != null) 'versi': versi,
      if (tugasId != null) 'tugas_id': tugasId,
      if (jadwalId != null) 'jadwal_id': jadwalId,
      if (payload != null) 'payload': payload,
      if (percobaan != null) 'percobaan': percobaan,
      if (errorTerakhir != null) 'error_terakhir': errorTerakhir,
      if (cobaLagiSetelah != null) 'coba_lagi_setelah': cobaLagiSetelah,
      if (dibuatAt != null) 'dibuat_at': dibuatAt,
    });
  }

  OutboxCompanion copyWith({
    Value<int>? id,
    Value<String>? jenis,
    Value<String>? entitasId,
    Value<int>? versi,
    Value<String?>? tugasId,
    Value<String?>? jadwalId,
    Value<String>? payload,
    Value<int>? percobaan,
    Value<String?>? errorTerakhir,
    Value<DateTime?>? cobaLagiSetelah,
    Value<DateTime>? dibuatAt,
  }) {
    return OutboxCompanion(
      id: id ?? this.id,
      jenis: jenis ?? this.jenis,
      entitasId: entitasId ?? this.entitasId,
      versi: versi ?? this.versi,
      tugasId: tugasId ?? this.tugasId,
      jadwalId: jadwalId ?? this.jadwalId,
      payload: payload ?? this.payload,
      percobaan: percobaan ?? this.percobaan,
      errorTerakhir: errorTerakhir ?? this.errorTerakhir,
      cobaLagiSetelah: cobaLagiSetelah ?? this.cobaLagiSetelah,
      dibuatAt: dibuatAt ?? this.dibuatAt,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (id.present) {
      map['id'] = Variable<int>(id.value);
    }
    if (jenis.present) {
      map['jenis'] = Variable<String>(jenis.value);
    }
    if (entitasId.present) {
      map['entitas_id'] = Variable<String>(entitasId.value);
    }
    if (versi.present) {
      map['versi'] = Variable<int>(versi.value);
    }
    if (tugasId.present) {
      map['tugas_id'] = Variable<String>(tugasId.value);
    }
    if (jadwalId.present) {
      map['jadwal_id'] = Variable<String>(jadwalId.value);
    }
    if (payload.present) {
      map['payload'] = Variable<String>(payload.value);
    }
    if (percobaan.present) {
      map['percobaan'] = Variable<int>(percobaan.value);
    }
    if (errorTerakhir.present) {
      map['error_terakhir'] = Variable<String>(errorTerakhir.value);
    }
    if (cobaLagiSetelah.present) {
      map['coba_lagi_setelah'] = Variable<DateTime>(cobaLagiSetelah.value);
    }
    if (dibuatAt.present) {
      map['dibuat_at'] = Variable<DateTime>(dibuatAt.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('OutboxCompanion(')
          ..write('id: $id, ')
          ..write('jenis: $jenis, ')
          ..write('entitasId: $entitasId, ')
          ..write('versi: $versi, ')
          ..write('tugasId: $tugasId, ')
          ..write('jadwalId: $jadwalId, ')
          ..write('payload: $payload, ')
          ..write('percobaan: $percobaan, ')
          ..write('errorTerakhir: $errorTerakhir, ')
          ..write('cobaLagiSetelah: $cobaLagiSetelah, ')
          ..write('dibuatAt: $dibuatAt')
          ..write(')'))
        .toString();
  }
}

class $ReguCacheTable extends ReguCache
    with TableInfo<$ReguCacheTable, ReguCacheData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $ReguCacheTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _tugasIdMeta = const VerificationMeta(
    'tugasId',
  );
  @override
  late final GeneratedColumn<String> tugasId = GeneratedColumn<String>(
    'tugas_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _isiMeta = const VerificationMeta('isi');
  @override
  late final GeneratedColumn<String> isi = GeneratedColumn<String>(
    'isi',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _diambilAtMeta = const VerificationMeta(
    'diambilAt',
  );
  @override
  late final GeneratedColumn<DateTime> diambilAt = GeneratedColumn<DateTime>(
    'diambil_at',
    aliasedName,
    false,
    type: DriftSqlType.dateTime,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [tugasId, isi, diambilAt];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'regu_cache';
  @override
  VerificationContext validateIntegrity(
    Insertable<ReguCacheData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('tugas_id')) {
      context.handle(
        _tugasIdMeta,
        tugasId.isAcceptableOrUnknown(data['tugas_id']!, _tugasIdMeta),
      );
    } else if (isInserting) {
      context.missing(_tugasIdMeta);
    }
    if (data.containsKey('isi')) {
      context.handle(
        _isiMeta,
        isi.isAcceptableOrUnknown(data['isi']!, _isiMeta),
      );
    } else if (isInserting) {
      context.missing(_isiMeta);
    }
    if (data.containsKey('diambil_at')) {
      context.handle(
        _diambilAtMeta,
        diambilAt.isAcceptableOrUnknown(data['diambil_at']!, _diambilAtMeta),
      );
    } else if (isInserting) {
      context.missing(_diambilAtMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {tugasId};
  @override
  ReguCacheData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return ReguCacheData(
      tugasId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}tugas_id'],
      )!,
      isi: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}isi'],
      )!,
      diambilAt: attachedDatabase.typeMapping.read(
        DriftSqlType.dateTime,
        data['${effectivePrefix}diambil_at'],
      )!,
    );
  }

  @override
  $ReguCacheTable createAlias(String alias) {
    return $ReguCacheTable(attachedDatabase, alias);
  }
}

class ReguCacheData extends DataClass implements Insertable<ReguCacheData> {
  final String tugasId;

  /// Isi `data` respons apa adanya (JSON).
  final String isi;

  /// Waktu HP saat respons diterima.
  final DateTime diambilAt;
  const ReguCacheData({
    required this.tugasId,
    required this.isi,
    required this.diambilAt,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['tugas_id'] = Variable<String>(tugasId);
    map['isi'] = Variable<String>(isi);
    map['diambil_at'] = Variable<DateTime>(diambilAt);
    return map;
  }

  ReguCacheCompanion toCompanion(bool nullToAbsent) {
    return ReguCacheCompanion(
      tugasId: Value(tugasId),
      isi: Value(isi),
      diambilAt: Value(diambilAt),
    );
  }

  factory ReguCacheData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return ReguCacheData(
      tugasId: serializer.fromJson<String>(json['tugasId']),
      isi: serializer.fromJson<String>(json['isi']),
      diambilAt: serializer.fromJson<DateTime>(json['diambilAt']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'tugasId': serializer.toJson<String>(tugasId),
      'isi': serializer.toJson<String>(isi),
      'diambilAt': serializer.toJson<DateTime>(diambilAt),
    };
  }

  ReguCacheData copyWith({String? tugasId, String? isi, DateTime? diambilAt}) =>
      ReguCacheData(
        tugasId: tugasId ?? this.tugasId,
        isi: isi ?? this.isi,
        diambilAt: diambilAt ?? this.diambilAt,
      );
  ReguCacheData copyWithCompanion(ReguCacheCompanion data) {
    return ReguCacheData(
      tugasId: data.tugasId.present ? data.tugasId.value : this.tugasId,
      isi: data.isi.present ? data.isi.value : this.isi,
      diambilAt: data.diambilAt.present ? data.diambilAt.value : this.diambilAt,
    );
  }

  @override
  String toString() {
    return (StringBuffer('ReguCacheData(')
          ..write('tugasId: $tugasId, ')
          ..write('isi: $isi, ')
          ..write('diambilAt: $diambilAt')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(tugasId, isi, diambilAt);
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReguCacheData &&
          other.tugasId == this.tugasId &&
          other.isi == this.isi &&
          other.diambilAt == this.diambilAt);
}

class ReguCacheCompanion extends UpdateCompanion<ReguCacheData> {
  final Value<String> tugasId;
  final Value<String> isi;
  final Value<DateTime> diambilAt;
  final Value<int> rowid;
  const ReguCacheCompanion({
    this.tugasId = const Value.absent(),
    this.isi = const Value.absent(),
    this.diambilAt = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  ReguCacheCompanion.insert({
    required String tugasId,
    required String isi,
    required DateTime diambilAt,
    this.rowid = const Value.absent(),
  }) : tugasId = Value(tugasId),
       isi = Value(isi),
       diambilAt = Value(diambilAt);
  static Insertable<ReguCacheData> custom({
    Expression<String>? tugasId,
    Expression<String>? isi,
    Expression<DateTime>? diambilAt,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (tugasId != null) 'tugas_id': tugasId,
      if (isi != null) 'isi': isi,
      if (diambilAt != null) 'diambil_at': diambilAt,
      if (rowid != null) 'rowid': rowid,
    });
  }

  ReguCacheCompanion copyWith({
    Value<String>? tugasId,
    Value<String>? isi,
    Value<DateTime>? diambilAt,
    Value<int>? rowid,
  }) {
    return ReguCacheCompanion(
      tugasId: tugasId ?? this.tugasId,
      isi: isi ?? this.isi,
      diambilAt: diambilAt ?? this.diambilAt,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (tugasId.present) {
      map['tugas_id'] = Variable<String>(tugasId.value);
    }
    if (isi.present) {
      map['isi'] = Variable<String>(isi.value);
    }
    if (diambilAt.present) {
      map['diambil_at'] = Variable<DateTime>(diambilAt.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('ReguCacheCompanion(')
          ..write('tugasId: $tugasId, ')
          ..write('isi: $isi, ')
          ..write('diambilAt: $diambilAt, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

class $LunasBulananLokalTable extends LunasBulananLokal
    with TableInfo<$LunasBulananLokalTable, LunasBulananLokalData> {
  @override
  final GeneratedDatabase attachedDatabase;
  final String? _alias;
  $LunasBulananLokalTable(this.attachedDatabase, [this._alias]);
  static const VerificationMeta _rumahIdMeta = const VerificationMeta(
    'rumahId',
  );
  @override
  late final GeneratedColumn<String> rumahId = GeneratedColumn<String>(
    'rumah_id',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _bulanMeta = const VerificationMeta('bulan');
  @override
  late final GeneratedColumn<String> bulan = GeneratedColumn<String>(
    'bulan',
    aliasedName,
    false,
    type: DriftSqlType.string,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _targetMeta = const VerificationMeta('target');
  @override
  late final GeneratedColumn<int> target = GeneratedColumn<int>(
    'target',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _saldoAwalMeta = const VerificationMeta(
    'saldoAwal',
  );
  @override
  late final GeneratedColumn<int> saldoAwal = GeneratedColumn<int>(
    'saldo_awal',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _terbayarBulanIniMeta = const VerificationMeta(
    'terbayarBulanIni',
  );
  @override
  late final GeneratedColumn<int> terbayarBulanIni = GeneratedColumn<int>(
    'terbayar_bulan_ini',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _totalMeta = const VerificationMeta('total');
  @override
  late final GeneratedColumn<int> total = GeneratedColumn<int>(
    'total',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  static const VerificationMeta _lunasMeta = const VerificationMeta('lunas');
  @override
  late final GeneratedColumn<bool> lunas = GeneratedColumn<bool>(
    'lunas',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("lunas" IN (0, 1))',
    ),
  );
  static const VerificationMeta _terverifikasiMeta = const VerificationMeta(
    'terverifikasi',
  );
  @override
  late final GeneratedColumn<bool> terverifikasi = GeneratedColumn<bool>(
    'terverifikasi',
    aliasedName,
    false,
    type: DriftSqlType.bool,
    requiredDuringInsert: true,
    defaultConstraints: GeneratedColumn.constraintIsAlways(
      'CHECK ("terverifikasi" IN (0, 1))',
    ),
  );
  static const VerificationMeta _saldoBulanDepanMeta = const VerificationMeta(
    'saldoBulanDepan',
  );
  @override
  late final GeneratedColumn<int> saldoBulanDepan = GeneratedColumn<int>(
    'saldo_bulan_depan',
    aliasedName,
    false,
    type: DriftSqlType.int,
    requiredDuringInsert: true,
  );
  @override
  List<GeneratedColumn> get $columns => [
    rumahId,
    bulan,
    target,
    saldoAwal,
    terbayarBulanIni,
    total,
    lunas,
    terverifikasi,
    saldoBulanDepan,
  ];
  @override
  String get aliasedName => _alias ?? actualTableName;
  @override
  String get actualTableName => $name;
  static const String $name = 'lunas_bulanan_lokal';
  @override
  VerificationContext validateIntegrity(
    Insertable<LunasBulananLokalData> instance, {
    bool isInserting = false,
  }) {
    final context = VerificationContext();
    final data = instance.toColumns(true);
    if (data.containsKey('rumah_id')) {
      context.handle(
        _rumahIdMeta,
        rumahId.isAcceptableOrUnknown(data['rumah_id']!, _rumahIdMeta),
      );
    } else if (isInserting) {
      context.missing(_rumahIdMeta);
    }
    if (data.containsKey('bulan')) {
      context.handle(
        _bulanMeta,
        bulan.isAcceptableOrUnknown(data['bulan']!, _bulanMeta),
      );
    } else if (isInserting) {
      context.missing(_bulanMeta);
    }
    if (data.containsKey('target')) {
      context.handle(
        _targetMeta,
        target.isAcceptableOrUnknown(data['target']!, _targetMeta),
      );
    } else if (isInserting) {
      context.missing(_targetMeta);
    }
    if (data.containsKey('saldo_awal')) {
      context.handle(
        _saldoAwalMeta,
        saldoAwal.isAcceptableOrUnknown(data['saldo_awal']!, _saldoAwalMeta),
      );
    } else if (isInserting) {
      context.missing(_saldoAwalMeta);
    }
    if (data.containsKey('terbayar_bulan_ini')) {
      context.handle(
        _terbayarBulanIniMeta,
        terbayarBulanIni.isAcceptableOrUnknown(
          data['terbayar_bulan_ini']!,
          _terbayarBulanIniMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_terbayarBulanIniMeta);
    }
    if (data.containsKey('total')) {
      context.handle(
        _totalMeta,
        total.isAcceptableOrUnknown(data['total']!, _totalMeta),
      );
    } else if (isInserting) {
      context.missing(_totalMeta);
    }
    if (data.containsKey('lunas')) {
      context.handle(
        _lunasMeta,
        lunas.isAcceptableOrUnknown(data['lunas']!, _lunasMeta),
      );
    } else if (isInserting) {
      context.missing(_lunasMeta);
    }
    if (data.containsKey('terverifikasi')) {
      context.handle(
        _terverifikasiMeta,
        terverifikasi.isAcceptableOrUnknown(
          data['terverifikasi']!,
          _terverifikasiMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_terverifikasiMeta);
    }
    if (data.containsKey('saldo_bulan_depan')) {
      context.handle(
        _saldoBulanDepanMeta,
        saldoBulanDepan.isAcceptableOrUnknown(
          data['saldo_bulan_depan']!,
          _saldoBulanDepanMeta,
        ),
      );
    } else if (isInserting) {
      context.missing(_saldoBulanDepanMeta);
    }
    return context;
  }

  @override
  Set<GeneratedColumn> get $primaryKey => {rumahId};
  @override
  LunasBulananLokalData map(Map<String, dynamic> data, {String? tablePrefix}) {
    final effectivePrefix = tablePrefix != null ? '$tablePrefix.' : '';
    return LunasBulananLokalData(
      rumahId: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}rumah_id'],
      )!,
      bulan: attachedDatabase.typeMapping.read(
        DriftSqlType.string,
        data['${effectivePrefix}bulan'],
      )!,
      target: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}target'],
      )!,
      saldoAwal: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}saldo_awal'],
      )!,
      terbayarBulanIni: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}terbayar_bulan_ini'],
      )!,
      total: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}total'],
      )!,
      lunas: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}lunas'],
      )!,
      terverifikasi: attachedDatabase.typeMapping.read(
        DriftSqlType.bool,
        data['${effectivePrefix}terverifikasi'],
      )!,
      saldoBulanDepan: attachedDatabase.typeMapping.read(
        DriftSqlType.int,
        data['${effectivePrefix}saldo_bulan_depan'],
      )!,
    );
  }

  @override
  $LunasBulananLokalTable createAlias(String alias) {
    return $LunasBulananLokalTable(attachedDatabase, alias);
  }
}

class LunasBulananLokalData extends DataClass
    implements Insertable<LunasBulananLokalData> {
  final String rumahId;

  /// Bulan posisi ini dari server, format "YYYY-MM" (bulan berjalan WIB).
  final String bulan;
  final int target;
  final int saldoAwal;
  final int terbayarBulanIni;
  final int total;
  final bool lunas;
  final bool terverifikasi;
  final int saldoBulanDepan;
  const LunasBulananLokalData({
    required this.rumahId,
    required this.bulan,
    required this.target,
    required this.saldoAwal,
    required this.terbayarBulanIni,
    required this.total,
    required this.lunas,
    required this.terverifikasi,
    required this.saldoBulanDepan,
  });
  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    map['rumah_id'] = Variable<String>(rumahId);
    map['bulan'] = Variable<String>(bulan);
    map['target'] = Variable<int>(target);
    map['saldo_awal'] = Variable<int>(saldoAwal);
    map['terbayar_bulan_ini'] = Variable<int>(terbayarBulanIni);
    map['total'] = Variable<int>(total);
    map['lunas'] = Variable<bool>(lunas);
    map['terverifikasi'] = Variable<bool>(terverifikasi);
    map['saldo_bulan_depan'] = Variable<int>(saldoBulanDepan);
    return map;
  }

  LunasBulananLokalCompanion toCompanion(bool nullToAbsent) {
    return LunasBulananLokalCompanion(
      rumahId: Value(rumahId),
      bulan: Value(bulan),
      target: Value(target),
      saldoAwal: Value(saldoAwal),
      terbayarBulanIni: Value(terbayarBulanIni),
      total: Value(total),
      lunas: Value(lunas),
      terverifikasi: Value(terverifikasi),
      saldoBulanDepan: Value(saldoBulanDepan),
    );
  }

  factory LunasBulananLokalData.fromJson(
    Map<String, dynamic> json, {
    ValueSerializer? serializer,
  }) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return LunasBulananLokalData(
      rumahId: serializer.fromJson<String>(json['rumahId']),
      bulan: serializer.fromJson<String>(json['bulan']),
      target: serializer.fromJson<int>(json['target']),
      saldoAwal: serializer.fromJson<int>(json['saldoAwal']),
      terbayarBulanIni: serializer.fromJson<int>(json['terbayarBulanIni']),
      total: serializer.fromJson<int>(json['total']),
      lunas: serializer.fromJson<bool>(json['lunas']),
      terverifikasi: serializer.fromJson<bool>(json['terverifikasi']),
      saldoBulanDepan: serializer.fromJson<int>(json['saldoBulanDepan']),
    );
  }
  @override
  Map<String, dynamic> toJson({ValueSerializer? serializer}) {
    serializer ??= driftRuntimeOptions.defaultSerializer;
    return <String, dynamic>{
      'rumahId': serializer.toJson<String>(rumahId),
      'bulan': serializer.toJson<String>(bulan),
      'target': serializer.toJson<int>(target),
      'saldoAwal': serializer.toJson<int>(saldoAwal),
      'terbayarBulanIni': serializer.toJson<int>(terbayarBulanIni),
      'total': serializer.toJson<int>(total),
      'lunas': serializer.toJson<bool>(lunas),
      'terverifikasi': serializer.toJson<bool>(terverifikasi),
      'saldoBulanDepan': serializer.toJson<int>(saldoBulanDepan),
    };
  }

  LunasBulananLokalData copyWith({
    String? rumahId,
    String? bulan,
    int? target,
    int? saldoAwal,
    int? terbayarBulanIni,
    int? total,
    bool? lunas,
    bool? terverifikasi,
    int? saldoBulanDepan,
  }) => LunasBulananLokalData(
    rumahId: rumahId ?? this.rumahId,
    bulan: bulan ?? this.bulan,
    target: target ?? this.target,
    saldoAwal: saldoAwal ?? this.saldoAwal,
    terbayarBulanIni: terbayarBulanIni ?? this.terbayarBulanIni,
    total: total ?? this.total,
    lunas: lunas ?? this.lunas,
    terverifikasi: terverifikasi ?? this.terverifikasi,
    saldoBulanDepan: saldoBulanDepan ?? this.saldoBulanDepan,
  );
  LunasBulananLokalData copyWithCompanion(LunasBulananLokalCompanion data) {
    return LunasBulananLokalData(
      rumahId: data.rumahId.present ? data.rumahId.value : this.rumahId,
      bulan: data.bulan.present ? data.bulan.value : this.bulan,
      target: data.target.present ? data.target.value : this.target,
      saldoAwal: data.saldoAwal.present ? data.saldoAwal.value : this.saldoAwal,
      terbayarBulanIni: data.terbayarBulanIni.present
          ? data.terbayarBulanIni.value
          : this.terbayarBulanIni,
      total: data.total.present ? data.total.value : this.total,
      lunas: data.lunas.present ? data.lunas.value : this.lunas,
      terverifikasi: data.terverifikasi.present
          ? data.terverifikasi.value
          : this.terverifikasi,
      saldoBulanDepan: data.saldoBulanDepan.present
          ? data.saldoBulanDepan.value
          : this.saldoBulanDepan,
    );
  }

  @override
  String toString() {
    return (StringBuffer('LunasBulananLokalData(')
          ..write('rumahId: $rumahId, ')
          ..write('bulan: $bulan, ')
          ..write('target: $target, ')
          ..write('saldoAwal: $saldoAwal, ')
          ..write('terbayarBulanIni: $terbayarBulanIni, ')
          ..write('total: $total, ')
          ..write('lunas: $lunas, ')
          ..write('terverifikasi: $terverifikasi, ')
          ..write('saldoBulanDepan: $saldoBulanDepan')
          ..write(')'))
        .toString();
  }

  @override
  int get hashCode => Object.hash(
    rumahId,
    bulan,
    target,
    saldoAwal,
    terbayarBulanIni,
    total,
    lunas,
    terverifikasi,
    saldoBulanDepan,
  );
  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LunasBulananLokalData &&
          other.rumahId == this.rumahId &&
          other.bulan == this.bulan &&
          other.target == this.target &&
          other.saldoAwal == this.saldoAwal &&
          other.terbayarBulanIni == this.terbayarBulanIni &&
          other.total == this.total &&
          other.lunas == this.lunas &&
          other.terverifikasi == this.terverifikasi &&
          other.saldoBulanDepan == this.saldoBulanDepan);
}

class LunasBulananLokalCompanion
    extends UpdateCompanion<LunasBulananLokalData> {
  final Value<String> rumahId;
  final Value<String> bulan;
  final Value<int> target;
  final Value<int> saldoAwal;
  final Value<int> terbayarBulanIni;
  final Value<int> total;
  final Value<bool> lunas;
  final Value<bool> terverifikasi;
  final Value<int> saldoBulanDepan;
  final Value<int> rowid;
  const LunasBulananLokalCompanion({
    this.rumahId = const Value.absent(),
    this.bulan = const Value.absent(),
    this.target = const Value.absent(),
    this.saldoAwal = const Value.absent(),
    this.terbayarBulanIni = const Value.absent(),
    this.total = const Value.absent(),
    this.lunas = const Value.absent(),
    this.terverifikasi = const Value.absent(),
    this.saldoBulanDepan = const Value.absent(),
    this.rowid = const Value.absent(),
  });
  LunasBulananLokalCompanion.insert({
    required String rumahId,
    required String bulan,
    required int target,
    required int saldoAwal,
    required int terbayarBulanIni,
    required int total,
    required bool lunas,
    required bool terverifikasi,
    required int saldoBulanDepan,
    this.rowid = const Value.absent(),
  }) : rumahId = Value(rumahId),
       bulan = Value(bulan),
       target = Value(target),
       saldoAwal = Value(saldoAwal),
       terbayarBulanIni = Value(terbayarBulanIni),
       total = Value(total),
       lunas = Value(lunas),
       terverifikasi = Value(terverifikasi),
       saldoBulanDepan = Value(saldoBulanDepan);
  static Insertable<LunasBulananLokalData> custom({
    Expression<String>? rumahId,
    Expression<String>? bulan,
    Expression<int>? target,
    Expression<int>? saldoAwal,
    Expression<int>? terbayarBulanIni,
    Expression<int>? total,
    Expression<bool>? lunas,
    Expression<bool>? terverifikasi,
    Expression<int>? saldoBulanDepan,
    Expression<int>? rowid,
  }) {
    return RawValuesInsertable({
      if (rumahId != null) 'rumah_id': rumahId,
      if (bulan != null) 'bulan': bulan,
      if (target != null) 'target': target,
      if (saldoAwal != null) 'saldo_awal': saldoAwal,
      if (terbayarBulanIni != null) 'terbayar_bulan_ini': terbayarBulanIni,
      if (total != null) 'total': total,
      if (lunas != null) 'lunas': lunas,
      if (terverifikasi != null) 'terverifikasi': terverifikasi,
      if (saldoBulanDepan != null) 'saldo_bulan_depan': saldoBulanDepan,
      if (rowid != null) 'rowid': rowid,
    });
  }

  LunasBulananLokalCompanion copyWith({
    Value<String>? rumahId,
    Value<String>? bulan,
    Value<int>? target,
    Value<int>? saldoAwal,
    Value<int>? terbayarBulanIni,
    Value<int>? total,
    Value<bool>? lunas,
    Value<bool>? terverifikasi,
    Value<int>? saldoBulanDepan,
    Value<int>? rowid,
  }) {
    return LunasBulananLokalCompanion(
      rumahId: rumahId ?? this.rumahId,
      bulan: bulan ?? this.bulan,
      target: target ?? this.target,
      saldoAwal: saldoAwal ?? this.saldoAwal,
      terbayarBulanIni: terbayarBulanIni ?? this.terbayarBulanIni,
      total: total ?? this.total,
      lunas: lunas ?? this.lunas,
      terverifikasi: terverifikasi ?? this.terverifikasi,
      saldoBulanDepan: saldoBulanDepan ?? this.saldoBulanDepan,
      rowid: rowid ?? this.rowid,
    );
  }

  @override
  Map<String, Expression> toColumns(bool nullToAbsent) {
    final map = <String, Expression>{};
    if (rumahId.present) {
      map['rumah_id'] = Variable<String>(rumahId.value);
    }
    if (bulan.present) {
      map['bulan'] = Variable<String>(bulan.value);
    }
    if (target.present) {
      map['target'] = Variable<int>(target.value);
    }
    if (saldoAwal.present) {
      map['saldo_awal'] = Variable<int>(saldoAwal.value);
    }
    if (terbayarBulanIni.present) {
      map['terbayar_bulan_ini'] = Variable<int>(terbayarBulanIni.value);
    }
    if (total.present) {
      map['total'] = Variable<int>(total.value);
    }
    if (lunas.present) {
      map['lunas'] = Variable<bool>(lunas.value);
    }
    if (terverifikasi.present) {
      map['terverifikasi'] = Variable<bool>(terverifikasi.value);
    }
    if (saldoBulanDepan.present) {
      map['saldo_bulan_depan'] = Variable<int>(saldoBulanDepan.value);
    }
    if (rowid.present) {
      map['rowid'] = Variable<int>(rowid.value);
    }
    return map;
  }

  @override
  String toString() {
    return (StringBuffer('LunasBulananLokalCompanion(')
          ..write('rumahId: $rumahId, ')
          ..write('bulan: $bulan, ')
          ..write('target: $target, ')
          ..write('saldoAwal: $saldoAwal, ')
          ..write('terbayarBulanIni: $terbayarBulanIni, ')
          ..write('total: $total, ')
          ..write('lunas: $lunas, ')
          ..write('terverifikasi: $terverifikasi, ')
          ..write('saldoBulanDepan: $saldoBulanDepan, ')
          ..write('rowid: $rowid')
          ..write(')'))
        .toString();
  }
}

abstract class _$AppDatabase extends GeneratedDatabase {
  _$AppDatabase(QueryExecutor e) : super(e);
  $AppDatabaseManager get managers => $AppDatabaseManager(this);
  late final $MetaSyncTable metaSync = $MetaSyncTable(this);
  late final $ZonaLokalTable zonaLokal = $ZonaLokalTable(this);
  late final $RumahLokalTable rumahLokal = $RumahLokalTable(this);
  late final $QrLokalTable qrLokal = $QrLokalTable(this);
  late final $PeriodeLokalTable periodeLokal = $PeriodeLokalTable(this);
  late final $JadwalLokalTable jadwalLokal = $JadwalLokalTable(this);
  late final $TugasLokalTable tugasLokal = $TugasLokalTable(this);
  late final $AbsensiLokalTable absensiLokal = $AbsensiLokalTable(this);
  late final $PencatatanLokalTable pencatatanLokal = $PencatatanLokalTable(
    this,
  );
  late final $OutboxTable outbox = $OutboxTable(this);
  late final $ReguCacheTable reguCache = $ReguCacheTable(this);
  late final $LunasBulananLokalTable lunasBulananLokal =
      $LunasBulananLokalTable(this);
  @override
  Iterable<TableInfo<Table, Object?>> get allTables =>
      allSchemaEntities.whereType<TableInfo<Table, Object?>>();
  @override
  List<DatabaseSchemaEntity> get allSchemaEntities => [
    metaSync,
    zonaLokal,
    rumahLokal,
    qrLokal,
    periodeLokal,
    jadwalLokal,
    tugasLokal,
    absensiLokal,
    pencatatanLokal,
    outbox,
    reguCache,
    lunasBulananLokal,
  ];
  @override
  DriftDatabaseOptions get options =>
      const DriftDatabaseOptions(storeDateTimeAsText: true);
}

typedef $$MetaSyncTableCreateCompanionBuilder = MetaSyncCompanion Function({
  required String kunci,
  Value<String?> nilai,
  Value<int> rowid,
});
typedef $$MetaSyncTableUpdateCompanionBuilder = MetaSyncCompanion Function({
  Value<String> kunci,
  Value<String?> nilai,
  Value<int> rowid,
});

class $$MetaSyncTableFilterComposer
    extends Composer<_$AppDatabase, $MetaSyncTable> {
  $$MetaSyncTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get kunci => $composableBuilder(
    column: $table.kunci,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nilai => $composableBuilder(
    column: $table.nilai,
    builder: (column) => ColumnFilters(column),
  );
}

class $$MetaSyncTableOrderingComposer
    extends Composer<_$AppDatabase, $MetaSyncTable> {
  $$MetaSyncTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get kunci => $composableBuilder(
    column: $table.kunci,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nilai => $composableBuilder(
    column: $table.nilai,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$MetaSyncTableAnnotationComposer
    extends Composer<_$AppDatabase, $MetaSyncTable> {
  $$MetaSyncTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get kunci =>
      $composableBuilder(column: $table.kunci, builder: (column) => column);

  GeneratedColumn<String> get nilai =>
      $composableBuilder(column: $table.nilai, builder: (column) => column);
}

class $$MetaSyncTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $MetaSyncTable,
          MetaSyncData,
          $$MetaSyncTableFilterComposer,
          $$MetaSyncTableOrderingComposer,
          $$MetaSyncTableAnnotationComposer,
          $$MetaSyncTableCreateCompanionBuilder,
          $$MetaSyncTableUpdateCompanionBuilder,
          (
            MetaSyncData,
            BaseReferences<_$AppDatabase, $MetaSyncTable, MetaSyncData>,
          ),
          MetaSyncData,
          PrefetchHooks Function()
        > {
  $$MetaSyncTableTableManager(_$AppDatabase db, $MetaSyncTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$MetaSyncTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$MetaSyncTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$MetaSyncTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback: ({
            Value<String> kunci = const Value.absent(),
            Value<String?> nilai = const Value.absent(),
            Value<int> rowid = const Value.absent(),
          }) => MetaSyncCompanion(kunci: kunci, nilai: nilai, rowid: rowid),
          createCompanionCallback:
              ({
                required String kunci,
                Value<String?> nilai = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => MetaSyncCompanion.insert(
                kunci: kunci,
                nilai: nilai,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$MetaSyncTable, MetaSyncData>(table),
                  BaseReferences<_$AppDatabase, $MetaSyncTable, MetaSyncData>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$MetaSyncTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $MetaSyncTable,
      MetaSyncData,
      $$MetaSyncTableFilterComposer,
      $$MetaSyncTableOrderingComposer,
      $$MetaSyncTableAnnotationComposer,
      $$MetaSyncTableCreateCompanionBuilder,
      $$MetaSyncTableUpdateCompanionBuilder,
      (
        MetaSyncData,
        BaseReferences<_$AppDatabase, $MetaSyncTable, MetaSyncData>,
      ),
      MetaSyncData,
      PrefetchHooks Function()
    >;
typedef $$ZonaLokalTableCreateCompanionBuilder = ZonaLokalCompanion Function({
  required String id,
  required String nama,
  Value<int?> urutan,
  Value<int> rowid,
});
typedef $$ZonaLokalTableUpdateCompanionBuilder = ZonaLokalCompanion Function({
  Value<String> id,
  Value<String> nama,
  Value<int?> urutan,
  Value<int> rowid,
});

class $$ZonaLokalTableFilterComposer
    extends Composer<_$AppDatabase, $ZonaLokalTable> {
  $$ZonaLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nama => $composableBuilder(
    column: $table.nama,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get urutan => $composableBuilder(
    column: $table.urutan,
    builder: (column) => ColumnFilters(column),
  );
}

class $$ZonaLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $ZonaLokalTable> {
  $$ZonaLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nama => $composableBuilder(
    column: $table.nama,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get urutan => $composableBuilder(
    column: $table.urutan,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$ZonaLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $ZonaLokalTable> {
  $$ZonaLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get nama =>
      $composableBuilder(column: $table.nama, builder: (column) => column);

  GeneratedColumn<int> get urutan =>
      $composableBuilder(column: $table.urutan, builder: (column) => column);
}

class $$ZonaLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $ZonaLokalTable,
          ZonaLokalData,
          $$ZonaLokalTableFilterComposer,
          $$ZonaLokalTableOrderingComposer,
          $$ZonaLokalTableAnnotationComposer,
          $$ZonaLokalTableCreateCompanionBuilder,
          $$ZonaLokalTableUpdateCompanionBuilder,
          (
            ZonaLokalData,
            BaseReferences<_$AppDatabase, $ZonaLokalTable, ZonaLokalData>,
          ),
          ZonaLokalData,
          PrefetchHooks Function()
        > {
  $$ZonaLokalTableTableManager(_$AppDatabase db, $ZonaLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ZonaLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ZonaLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ZonaLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> nama = const Value.absent(),
                Value<int?> urutan = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ZonaLokalCompanion(
                id: id,
                nama: nama,
                urutan: urutan,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String nama,
                Value<int?> urutan = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ZonaLokalCompanion.insert(
                id: id,
                nama: nama,
                urutan: urutan,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ZonaLokalTable, ZonaLokalData>(table),
                  BaseReferences<_$AppDatabase, $ZonaLokalTable, ZonaLokalData>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$ZonaLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $ZonaLokalTable,
      ZonaLokalData,
      $$ZonaLokalTableFilterComposer,
      $$ZonaLokalTableOrderingComposer,
      $$ZonaLokalTableAnnotationComposer,
      $$ZonaLokalTableCreateCompanionBuilder,
      $$ZonaLokalTableUpdateCompanionBuilder,
      (
        ZonaLokalData,
        BaseReferences<_$AppDatabase, $ZonaLokalTable, ZonaLokalData>,
      ),
      ZonaLokalData,
      PrefetchHooks Function()
    >;
typedef $$RumahLokalTableCreateCompanionBuilder = RumahLokalCompanion Function({
  required String id,
  required String kodeRumah,
  Value<String?> zonaId,
  Value<String?> alamat,
  Value<String?> nomorRumah,
  Value<String?> namaKepalaKeluarga,
  required int nominalDefault,
  required String statusHunian,
  Value<int> rowid,
});
typedef $$RumahLokalTableUpdateCompanionBuilder = RumahLokalCompanion Function({
  Value<String> id,
  Value<String> kodeRumah,
  Value<String?> zonaId,
  Value<String?> alamat,
  Value<String?> nomorRumah,
  Value<String?> namaKepalaKeluarga,
  Value<int> nominalDefault,
  Value<String> statusHunian,
  Value<int> rowid,
});

class $$RumahLokalTableFilterComposer
    extends Composer<_$AppDatabase, $RumahLokalTable> {
  $$RumahLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get kodeRumah => $composableBuilder(
    column: $table.kodeRumah,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get zonaId => $composableBuilder(
    column: $table.zonaId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get alamat => $composableBuilder(
    column: $table.alamat,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get nomorRumah => $composableBuilder(
    column: $table.nomorRumah,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get namaKepalaKeluarga => $composableBuilder(
    column: $table.namaKepalaKeluarga,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get nominalDefault => $composableBuilder(
    column: $table.nominalDefault,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get statusHunian => $composableBuilder(
    column: $table.statusHunian,
    builder: (column) => ColumnFilters(column),
  );
}

class $$RumahLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $RumahLokalTable> {
  $$RumahLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get kodeRumah => $composableBuilder(
    column: $table.kodeRumah,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get zonaId => $composableBuilder(
    column: $table.zonaId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get alamat => $composableBuilder(
    column: $table.alamat,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get nomorRumah => $composableBuilder(
    column: $table.nomorRumah,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get namaKepalaKeluarga => $composableBuilder(
    column: $table.namaKepalaKeluarga,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get nominalDefault => $composableBuilder(
    column: $table.nominalDefault,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get statusHunian => $composableBuilder(
    column: $table.statusHunian,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$RumahLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $RumahLokalTable> {
  $$RumahLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get kodeRumah =>
      $composableBuilder(column: $table.kodeRumah, builder: (column) => column);

  GeneratedColumn<String> get zonaId =>
      $composableBuilder(column: $table.zonaId, builder: (column) => column);

  GeneratedColumn<String> get alamat =>
      $composableBuilder(column: $table.alamat, builder: (column) => column);

  GeneratedColumn<String> get nomorRumah => $composableBuilder(
    column: $table.nomorRumah,
    builder: (column) => column,
  );

  GeneratedColumn<String> get namaKepalaKeluarga => $composableBuilder(
    column: $table.namaKepalaKeluarga,
    builder: (column) => column,
  );

  GeneratedColumn<int> get nominalDefault => $composableBuilder(
    column: $table.nominalDefault,
    builder: (column) => column,
  );

  GeneratedColumn<String> get statusHunian => $composableBuilder(
    column: $table.statusHunian,
    builder: (column) => column,
  );
}

class $$RumahLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $RumahLokalTable,
          RumahLokalData,
          $$RumahLokalTableFilterComposer,
          $$RumahLokalTableOrderingComposer,
          $$RumahLokalTableAnnotationComposer,
          $$RumahLokalTableCreateCompanionBuilder,
          $$RumahLokalTableUpdateCompanionBuilder,
          (
            RumahLokalData,
            BaseReferences<_$AppDatabase, $RumahLokalTable, RumahLokalData>,
          ),
          RumahLokalData,
          PrefetchHooks Function()
        > {
  $$RumahLokalTableTableManager(_$AppDatabase db, $RumahLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$RumahLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$RumahLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$RumahLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> kodeRumah = const Value.absent(),
                Value<String?> zonaId = const Value.absent(),
                Value<String?> alamat = const Value.absent(),
                Value<String?> nomorRumah = const Value.absent(),
                Value<String?> namaKepalaKeluarga = const Value.absent(),
                Value<int> nominalDefault = const Value.absent(),
                Value<String> statusHunian = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => RumahLokalCompanion(
                id: id,
                kodeRumah: kodeRumah,
                zonaId: zonaId,
                alamat: alamat,
                nomorRumah: nomorRumah,
                namaKepalaKeluarga: namaKepalaKeluarga,
                nominalDefault: nominalDefault,
                statusHunian: statusHunian,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String kodeRumah,
                Value<String?> zonaId = const Value.absent(),
                Value<String?> alamat = const Value.absent(),
                Value<String?> nomorRumah = const Value.absent(),
                Value<String?> namaKepalaKeluarga = const Value.absent(),
                required int nominalDefault,
                required String statusHunian,
                Value<int> rowid = const Value.absent(),
              }) => RumahLokalCompanion.insert(
                id: id,
                kodeRumah: kodeRumah,
                zonaId: zonaId,
                alamat: alamat,
                nomorRumah: nomorRumah,
                namaKepalaKeluarga: namaKepalaKeluarga,
                nominalDefault: nominalDefault,
                statusHunian: statusHunian,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$RumahLokalTable, RumahLokalData>(table),
                  BaseReferences<
                    _$AppDatabase,
                    $RumahLokalTable,
                    RumahLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$RumahLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $RumahLokalTable,
      RumahLokalData,
      $$RumahLokalTableFilterComposer,
      $$RumahLokalTableOrderingComposer,
      $$RumahLokalTableAnnotationComposer,
      $$RumahLokalTableCreateCompanionBuilder,
      $$RumahLokalTableUpdateCompanionBuilder,
      (
        RumahLokalData,
        BaseReferences<_$AppDatabase, $RumahLokalTable, RumahLokalData>,
      ),
      RumahLokalData,
      PrefetchHooks Function()
    >;
typedef $$QrLokalTableCreateCompanionBuilder = QrLokalCompanion Function({
  required String id,
  required String rumahId,
  Value<String?> isiQr,
  Value<bool> aktif,
  Value<int> rowid,
});
typedef $$QrLokalTableUpdateCompanionBuilder = QrLokalCompanion Function({
  Value<String> id,
  Value<String> rumahId,
  Value<String?> isiQr,
  Value<bool> aktif,
  Value<int> rowid,
});

class $$QrLokalTableFilterComposer
    extends Composer<_$AppDatabase, $QrLokalTable> {
  $$QrLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get isiQr => $composableBuilder(
    column: $table.isiQr,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get aktif => $composableBuilder(
    column: $table.aktif,
    builder: (column) => ColumnFilters(column),
  );
}

class $$QrLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $QrLokalTable> {
  $$QrLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get isiQr => $composableBuilder(
    column: $table.isiQr,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get aktif => $composableBuilder(
    column: $table.aktif,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$QrLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $QrLokalTable> {
  $$QrLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get rumahId =>
      $composableBuilder(column: $table.rumahId, builder: (column) => column);

  GeneratedColumn<String> get isiQr =>
      $composableBuilder(column: $table.isiQr, builder: (column) => column);

  GeneratedColumn<bool> get aktif =>
      $composableBuilder(column: $table.aktif, builder: (column) => column);
}

class $$QrLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $QrLokalTable,
          QrLokalData,
          $$QrLokalTableFilterComposer,
          $$QrLokalTableOrderingComposer,
          $$QrLokalTableAnnotationComposer,
          $$QrLokalTableCreateCompanionBuilder,
          $$QrLokalTableUpdateCompanionBuilder,
          (
            QrLokalData,
            BaseReferences<_$AppDatabase, $QrLokalTable, QrLokalData>,
          ),
          QrLokalData,
          PrefetchHooks Function()
        > {
  $$QrLokalTableTableManager(_$AppDatabase db, $QrLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$QrLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$QrLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$QrLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> rumahId = const Value.absent(),
                Value<String?> isiQr = const Value.absent(),
                Value<bool> aktif = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => QrLokalCompanion(
                id: id,
                rumahId: rumahId,
                isiQr: isiQr,
                aktif: aktif,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String rumahId,
                Value<String?> isiQr = const Value.absent(),
                Value<bool> aktif = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => QrLokalCompanion.insert(
                id: id,
                rumahId: rumahId,
                isiQr: isiQr,
                aktif: aktif,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$QrLokalTable, QrLokalData>(table),
                  BaseReferences<_$AppDatabase, $QrLokalTable, QrLokalData>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$QrLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $QrLokalTable,
      QrLokalData,
      $$QrLokalTableFilterComposer,
      $$QrLokalTableOrderingComposer,
      $$QrLokalTableAnnotationComposer,
      $$QrLokalTableCreateCompanionBuilder,
      $$QrLokalTableUpdateCompanionBuilder,
      (QrLokalData, BaseReferences<_$AppDatabase, $QrLokalTable, QrLokalData>),
      QrLokalData,
      PrefetchHooks Function()
    >;
typedef $$PeriodeLokalTableCreateCompanionBuilder =
    PeriodeLokalCompanion Function({
      required String id,
      required String kode,
      required String tanggalMulai,
      required String tanggalSelesai,
      required String status,
      Value<int> rowid,
    });
typedef $$PeriodeLokalTableUpdateCompanionBuilder =
    PeriodeLokalCompanion Function({
      Value<String> id,
      Value<String> kode,
      Value<String> tanggalMulai,
      Value<String> tanggalSelesai,
      Value<String> status,
      Value<int> rowid,
    });

class $$PeriodeLokalTableFilterComposer
    extends Composer<_$AppDatabase, $PeriodeLokalTable> {
  $$PeriodeLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get kode => $composableBuilder(
    column: $table.kode,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tanggalMulai => $composableBuilder(
    column: $table.tanggalMulai,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tanggalSelesai => $composableBuilder(
    column: $table.tanggalSelesai,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnFilters(column),
  );
}

class $$PeriodeLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $PeriodeLokalTable> {
  $$PeriodeLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get kode => $composableBuilder(
    column: $table.kode,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tanggalMulai => $composableBuilder(
    column: $table.tanggalMulai,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tanggalSelesai => $composableBuilder(
    column: $table.tanggalSelesai,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$PeriodeLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $PeriodeLokalTable> {
  $$PeriodeLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get kode =>
      $composableBuilder(column: $table.kode, builder: (column) => column);

  GeneratedColumn<String> get tanggalMulai => $composableBuilder(
    column: $table.tanggalMulai,
    builder: (column) => column,
  );

  GeneratedColumn<String> get tanggalSelesai => $composableBuilder(
    column: $table.tanggalSelesai,
    builder: (column) => column,
  );

  GeneratedColumn<String> get status =>
      $composableBuilder(column: $table.status, builder: (column) => column);
}

class $$PeriodeLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $PeriodeLokalTable,
          PeriodeLokalData,
          $$PeriodeLokalTableFilterComposer,
          $$PeriodeLokalTableOrderingComposer,
          $$PeriodeLokalTableAnnotationComposer,
          $$PeriodeLokalTableCreateCompanionBuilder,
          $$PeriodeLokalTableUpdateCompanionBuilder,
          (
            PeriodeLokalData,
            BaseReferences<_$AppDatabase, $PeriodeLokalTable, PeriodeLokalData>,
          ),
          PeriodeLokalData,
          PrefetchHooks Function()
        > {
  $$PeriodeLokalTableTableManager(_$AppDatabase db, $PeriodeLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$PeriodeLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$PeriodeLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$PeriodeLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> kode = const Value.absent(),
                Value<String> tanggalMulai = const Value.absent(),
                Value<String> tanggalSelesai = const Value.absent(),
                Value<String> status = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PeriodeLokalCompanion(
                id: id,
                kode: kode,
                tanggalMulai: tanggalMulai,
                tanggalSelesai: tanggalSelesai,
                status: status,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String kode,
                required String tanggalMulai,
                required String tanggalSelesai,
                required String status,
                Value<int> rowid = const Value.absent(),
              }) => PeriodeLokalCompanion.insert(
                id: id,
                kode: kode,
                tanggalMulai: tanggalMulai,
                tanggalSelesai: tanggalSelesai,
                status: status,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$PeriodeLokalTable, PeriodeLokalData>(table),
                  BaseReferences<
                    _$AppDatabase,
                    $PeriodeLokalTable,
                    PeriodeLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$PeriodeLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $PeriodeLokalTable,
      PeriodeLokalData,
      $$PeriodeLokalTableFilterComposer,
      $$PeriodeLokalTableOrderingComposer,
      $$PeriodeLokalTableAnnotationComposer,
      $$PeriodeLokalTableCreateCompanionBuilder,
      $$PeriodeLokalTableUpdateCompanionBuilder,
      (
        PeriodeLokalData,
        BaseReferences<_$AppDatabase, $PeriodeLokalTable, PeriodeLokalData>,
      ),
      PeriodeLokalData,
      PrefetchHooks Function()
    >;
typedef $$JadwalLokalTableCreateCompanionBuilder =
    JadwalLokalCompanion Function({
      required String id,
      required String periodeId,
      required String tanggalTugas,
      Value<String?> jamMulai,
      Value<String?> jamSelesai,
      required String status,
      Value<String?> catatan,
      Value<String?> zonaId,
      Value<String?> zonaNama,
      Value<int> rowid,
    });
typedef $$JadwalLokalTableUpdateCompanionBuilder =
    JadwalLokalCompanion Function({
      Value<String> id,
      Value<String> periodeId,
      Value<String> tanggalTugas,
      Value<String?> jamMulai,
      Value<String?> jamSelesai,
      Value<String> status,
      Value<String?> catatan,
      Value<String?> zonaId,
      Value<String?> zonaNama,
      Value<int> rowid,
    });

class $$JadwalLokalTableFilterComposer
    extends Composer<_$AppDatabase, $JadwalLokalTable> {
  $$JadwalLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jamMulai => $composableBuilder(
    column: $table.jamMulai,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jamSelesai => $composableBuilder(
    column: $table.jamSelesai,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get zonaId => $composableBuilder(
    column: $table.zonaId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get zonaNama => $composableBuilder(
    column: $table.zonaNama,
    builder: (column) => ColumnFilters(column),
  );
}

class $$JadwalLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $JadwalLokalTable> {
  $$JadwalLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jamMulai => $composableBuilder(
    column: $table.jamMulai,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jamSelesai => $composableBuilder(
    column: $table.jamSelesai,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get zonaId => $composableBuilder(
    column: $table.zonaId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get zonaNama => $composableBuilder(
    column: $table.zonaNama,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$JadwalLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $JadwalLokalTable> {
  $$JadwalLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get periodeId =>
      $composableBuilder(column: $table.periodeId, builder: (column) => column);

  GeneratedColumn<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => column,
  );

  GeneratedColumn<String> get jamMulai =>
      $composableBuilder(column: $table.jamMulai, builder: (column) => column);

  GeneratedColumn<String> get jamSelesai => $composableBuilder(
    column: $table.jamSelesai,
    builder: (column) => column,
  );

  GeneratedColumn<String> get status =>
      $composableBuilder(column: $table.status, builder: (column) => column);

  GeneratedColumn<String> get catatan =>
      $composableBuilder(column: $table.catatan, builder: (column) => column);

  GeneratedColumn<String> get zonaId =>
      $composableBuilder(column: $table.zonaId, builder: (column) => column);

  GeneratedColumn<String> get zonaNama =>
      $composableBuilder(column: $table.zonaNama, builder: (column) => column);
}

class $$JadwalLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $JadwalLokalTable,
          JadwalLokalData,
          $$JadwalLokalTableFilterComposer,
          $$JadwalLokalTableOrderingComposer,
          $$JadwalLokalTableAnnotationComposer,
          $$JadwalLokalTableCreateCompanionBuilder,
          $$JadwalLokalTableUpdateCompanionBuilder,
          (
            JadwalLokalData,
            BaseReferences<_$AppDatabase, $JadwalLokalTable, JadwalLokalData>,
          ),
          JadwalLokalData,
          PrefetchHooks Function()
        > {
  $$JadwalLokalTableTableManager(_$AppDatabase db, $JadwalLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$JadwalLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$JadwalLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$JadwalLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> periodeId = const Value.absent(),
                Value<String> tanggalTugas = const Value.absent(),
                Value<String?> jamMulai = const Value.absent(),
                Value<String?> jamSelesai = const Value.absent(),
                Value<String> status = const Value.absent(),
                Value<String?> catatan = const Value.absent(),
                Value<String?> zonaId = const Value.absent(),
                Value<String?> zonaNama = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => JadwalLokalCompanion(
                id: id,
                periodeId: periodeId,
                tanggalTugas: tanggalTugas,
                jamMulai: jamMulai,
                jamSelesai: jamSelesai,
                status: status,
                catatan: catatan,
                zonaId: zonaId,
                zonaNama: zonaNama,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String periodeId,
                required String tanggalTugas,
                Value<String?> jamMulai = const Value.absent(),
                Value<String?> jamSelesai = const Value.absent(),
                required String status,
                Value<String?> catatan = const Value.absent(),
                Value<String?> zonaId = const Value.absent(),
                Value<String?> zonaNama = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => JadwalLokalCompanion.insert(
                id: id,
                periodeId: periodeId,
                tanggalTugas: tanggalTugas,
                jamMulai: jamMulai,
                jamSelesai: jamSelesai,
                status: status,
                catatan: catatan,
                zonaId: zonaId,
                zonaNama: zonaNama,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$JadwalLokalTable, JadwalLokalData>(table),
                  BaseReferences<
                    _$AppDatabase,
                    $JadwalLokalTable,
                    JadwalLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$JadwalLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $JadwalLokalTable,
      JadwalLokalData,
      $$JadwalLokalTableFilterComposer,
      $$JadwalLokalTableOrderingComposer,
      $$JadwalLokalTableAnnotationComposer,
      $$JadwalLokalTableCreateCompanionBuilder,
      $$JadwalLokalTableUpdateCompanionBuilder,
      (
        JadwalLokalData,
        BaseReferences<_$AppDatabase, $JadwalLokalTable, JadwalLokalData>,
      ),
      JadwalLokalData,
      PrefetchHooks Function()
    >;
typedef $$TugasLokalTableCreateCompanionBuilder = TugasLokalCompanion Function({
  required String id,
  required String jadwalId,
  required String periodeId,
  required String status,
  Value<String?> tanggalTugas,
  Value<int?> jumlahRumah,
  Value<int?> totalTercatat,
  Value<int?> uangDiserahkan,
  Value<DateTime?> diserahkanAt,
  Value<String?> catatanPetugas,
  Value<String?> keputusanVerifikasi,
  Value<String?> catatanVerifikasi,
  Value<DateTime?> updatedAt,
  Value<int> rowid,
});
typedef $$TugasLokalTableUpdateCompanionBuilder = TugasLokalCompanion Function({
  Value<String> id,
  Value<String> jadwalId,
  Value<String> periodeId,
  Value<String> status,
  Value<String?> tanggalTugas,
  Value<int?> jumlahRumah,
  Value<int?> totalTercatat,
  Value<int?> uangDiserahkan,
  Value<DateTime?> diserahkanAt,
  Value<String?> catatanPetugas,
  Value<String?> keputusanVerifikasi,
  Value<String?> catatanVerifikasi,
  Value<DateTime?> updatedAt,
  Value<int> rowid,
});

class $$TugasLokalTableFilterComposer
    extends Composer<_$AppDatabase, $TugasLokalTable> {
  $$TugasLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get jumlahRumah => $composableBuilder(
    column: $table.jumlahRumah,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get totalTercatat => $composableBuilder(
    column: $table.totalTercatat,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get uangDiserahkan => $composableBuilder(
    column: $table.uangDiserahkan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get diserahkanAt => $composableBuilder(
    column: $table.diserahkanAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get catatanPetugas => $composableBuilder(
    column: $table.catatanPetugas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get keputusanVerifikasi => $composableBuilder(
    column: $table.keputusanVerifikasi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get catatanVerifikasi => $composableBuilder(
    column: $table.catatanVerifikasi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnFilters(column),
  );
}

class $$TugasLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $TugasLokalTable> {
  $$TugasLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get jumlahRumah => $composableBuilder(
    column: $table.jumlahRumah,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get totalTercatat => $composableBuilder(
    column: $table.totalTercatat,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get uangDiserahkan => $composableBuilder(
    column: $table.uangDiserahkan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get diserahkanAt => $composableBuilder(
    column: $table.diserahkanAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get catatanPetugas => $composableBuilder(
    column: $table.catatanPetugas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get keputusanVerifikasi => $composableBuilder(
    column: $table.keputusanVerifikasi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get catatanVerifikasi => $composableBuilder(
    column: $table.catatanVerifikasi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get updatedAt => $composableBuilder(
    column: $table.updatedAt,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$TugasLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $TugasLokalTable> {
  $$TugasLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get jadwalId =>
      $composableBuilder(column: $table.jadwalId, builder: (column) => column);

  GeneratedColumn<String> get periodeId =>
      $composableBuilder(column: $table.periodeId, builder: (column) => column);

  GeneratedColumn<String> get status =>
      $composableBuilder(column: $table.status, builder: (column) => column);

  GeneratedColumn<String> get tanggalTugas => $composableBuilder(
    column: $table.tanggalTugas,
    builder: (column) => column,
  );

  GeneratedColumn<int> get jumlahRumah => $composableBuilder(
    column: $table.jumlahRumah,
    builder: (column) => column,
  );

  GeneratedColumn<int> get totalTercatat => $composableBuilder(
    column: $table.totalTercatat,
    builder: (column) => column,
  );

  GeneratedColumn<int> get uangDiserahkan => $composableBuilder(
    column: $table.uangDiserahkan,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get diserahkanAt => $composableBuilder(
    column: $table.diserahkanAt,
    builder: (column) => column,
  );

  GeneratedColumn<String> get catatanPetugas => $composableBuilder(
    column: $table.catatanPetugas,
    builder: (column) => column,
  );

  GeneratedColumn<String> get keputusanVerifikasi => $composableBuilder(
    column: $table.keputusanVerifikasi,
    builder: (column) => column,
  );

  GeneratedColumn<String> get catatanVerifikasi => $composableBuilder(
    column: $table.catatanVerifikasi,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get updatedAt =>
      $composableBuilder(column: $table.updatedAt, builder: (column) => column);
}

class $$TugasLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $TugasLokalTable,
          TugasLokalData,
          $$TugasLokalTableFilterComposer,
          $$TugasLokalTableOrderingComposer,
          $$TugasLokalTableAnnotationComposer,
          $$TugasLokalTableCreateCompanionBuilder,
          $$TugasLokalTableUpdateCompanionBuilder,
          (
            TugasLokalData,
            BaseReferences<_$AppDatabase, $TugasLokalTable, TugasLokalData>,
          ),
          TugasLokalData,
          PrefetchHooks Function()
        > {
  $$TugasLokalTableTableManager(_$AppDatabase db, $TugasLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$TugasLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$TugasLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$TugasLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> jadwalId = const Value.absent(),
                Value<String> periodeId = const Value.absent(),
                Value<String> status = const Value.absent(),
                Value<String?> tanggalTugas = const Value.absent(),
                Value<int?> jumlahRumah = const Value.absent(),
                Value<int?> totalTercatat = const Value.absent(),
                Value<int?> uangDiserahkan = const Value.absent(),
                Value<DateTime?> diserahkanAt = const Value.absent(),
                Value<String?> catatanPetugas = const Value.absent(),
                Value<String?> keputusanVerifikasi = const Value.absent(),
                Value<String?> catatanVerifikasi = const Value.absent(),
                Value<DateTime?> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => TugasLokalCompanion(
                id: id,
                jadwalId: jadwalId,
                periodeId: periodeId,
                status: status,
                tanggalTugas: tanggalTugas,
                jumlahRumah: jumlahRumah,
                totalTercatat: totalTercatat,
                uangDiserahkan: uangDiserahkan,
                diserahkanAt: diserahkanAt,
                catatanPetugas: catatanPetugas,
                keputusanVerifikasi: keputusanVerifikasi,
                catatanVerifikasi: catatanVerifikasi,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String jadwalId,
                required String periodeId,
                required String status,
                Value<String?> tanggalTugas = const Value.absent(),
                Value<int?> jumlahRumah = const Value.absent(),
                Value<int?> totalTercatat = const Value.absent(),
                Value<int?> uangDiserahkan = const Value.absent(),
                Value<DateTime?> diserahkanAt = const Value.absent(),
                Value<String?> catatanPetugas = const Value.absent(),
                Value<String?> keputusanVerifikasi = const Value.absent(),
                Value<String?> catatanVerifikasi = const Value.absent(),
                Value<DateTime?> updatedAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => TugasLokalCompanion.insert(
                id: id,
                jadwalId: jadwalId,
                periodeId: periodeId,
                status: status,
                tanggalTugas: tanggalTugas,
                jumlahRumah: jumlahRumah,
                totalTercatat: totalTercatat,
                uangDiserahkan: uangDiserahkan,
                diserahkanAt: diserahkanAt,
                catatanPetugas: catatanPetugas,
                keputusanVerifikasi: keputusanVerifikasi,
                catatanVerifikasi: catatanVerifikasi,
                updatedAt: updatedAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$TugasLokalTable, TugasLokalData>(table),
                  BaseReferences<
                    _$AppDatabase,
                    $TugasLokalTable,
                    TugasLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$TugasLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $TugasLokalTable,
      TugasLokalData,
      $$TugasLokalTableFilterComposer,
      $$TugasLokalTableOrderingComposer,
      $$TugasLokalTableAnnotationComposer,
      $$TugasLokalTableCreateCompanionBuilder,
      $$TugasLokalTableUpdateCompanionBuilder,
      (
        TugasLokalData,
        BaseReferences<_$AppDatabase, $TugasLokalTable, TugasLokalData>,
      ),
      TugasLokalData,
      PrefetchHooks Function()
    >;
typedef $$AbsensiLokalTableCreateCompanionBuilder =
    AbsensiLokalCompanion Function({
      required String id,
      required String jadwalId,
      Value<DateTime?> waktuMasuk,
      Value<DateTime?> waktuPulang,
      Value<DateTime?> waktuMasukPerangkat,
      Value<DateTime?> waktuPulangPerangkat,
      Value<String?> sumberMasuk,
      Value<String?> sumberPulang,
      Value<String?> status,
      Value<String?> catatan,
      Value<bool> masukTertunda,
      Value<bool> pulangTertunda,
      Value<String?> kodeSync,
      Value<String?> pesanSync,
      Value<int> rowid,
    });
typedef $$AbsensiLokalTableUpdateCompanionBuilder =
    AbsensiLokalCompanion Function({
      Value<String> id,
      Value<String> jadwalId,
      Value<DateTime?> waktuMasuk,
      Value<DateTime?> waktuPulang,
      Value<DateTime?> waktuMasukPerangkat,
      Value<DateTime?> waktuPulangPerangkat,
      Value<String?> sumberMasuk,
      Value<String?> sumberPulang,
      Value<String?> status,
      Value<String?> catatan,
      Value<bool> masukTertunda,
      Value<bool> pulangTertunda,
      Value<String?> kodeSync,
      Value<String?> pesanSync,
      Value<int> rowid,
    });

class $$AbsensiLokalTableFilterComposer
    extends Composer<_$AppDatabase, $AbsensiLokalTable> {
  $$AbsensiLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get waktuMasuk => $composableBuilder(
    column: $table.waktuMasuk,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get waktuPulang => $composableBuilder(
    column: $table.waktuPulang,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get waktuMasukPerangkat => $composableBuilder(
    column: $table.waktuMasukPerangkat,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get waktuPulangPerangkat => $composableBuilder(
    column: $table.waktuPulangPerangkat,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get sumberMasuk => $composableBuilder(
    column: $table.sumberMasuk,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get sumberPulang => $composableBuilder(
    column: $table.sumberPulang,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get masukTertunda => $composableBuilder(
    column: $table.masukTertunda,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get pulangTertunda => $composableBuilder(
    column: $table.pulangTertunda,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get kodeSync => $composableBuilder(
    column: $table.kodeSync,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get pesanSync => $composableBuilder(
    column: $table.pesanSync,
    builder: (column) => ColumnFilters(column),
  );
}

class $$AbsensiLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $AbsensiLokalTable> {
  $$AbsensiLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get waktuMasuk => $composableBuilder(
    column: $table.waktuMasuk,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get waktuPulang => $composableBuilder(
    column: $table.waktuPulang,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get waktuMasukPerangkat => $composableBuilder(
    column: $table.waktuMasukPerangkat,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get waktuPulangPerangkat => $composableBuilder(
    column: $table.waktuPulangPerangkat,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get sumberMasuk => $composableBuilder(
    column: $table.sumberMasuk,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get sumberPulang => $composableBuilder(
    column: $table.sumberPulang,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get masukTertunda => $composableBuilder(
    column: $table.masukTertunda,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get pulangTertunda => $composableBuilder(
    column: $table.pulangTertunda,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get kodeSync => $composableBuilder(
    column: $table.kodeSync,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get pesanSync => $composableBuilder(
    column: $table.pesanSync,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$AbsensiLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $AbsensiLokalTable> {
  $$AbsensiLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get jadwalId =>
      $composableBuilder(column: $table.jadwalId, builder: (column) => column);

  GeneratedColumn<DateTime> get waktuMasuk => $composableBuilder(
    column: $table.waktuMasuk,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get waktuPulang => $composableBuilder(
    column: $table.waktuPulang,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get waktuMasukPerangkat => $composableBuilder(
    column: $table.waktuMasukPerangkat,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get waktuPulangPerangkat => $composableBuilder(
    column: $table.waktuPulangPerangkat,
    builder: (column) => column,
  );

  GeneratedColumn<String> get sumberMasuk => $composableBuilder(
    column: $table.sumberMasuk,
    builder: (column) => column,
  );

  GeneratedColumn<String> get sumberPulang => $composableBuilder(
    column: $table.sumberPulang,
    builder: (column) => column,
  );

  GeneratedColumn<String> get status =>
      $composableBuilder(column: $table.status, builder: (column) => column);

  GeneratedColumn<String> get catatan =>
      $composableBuilder(column: $table.catatan, builder: (column) => column);

  GeneratedColumn<bool> get masukTertunda => $composableBuilder(
    column: $table.masukTertunda,
    builder: (column) => column,
  );

  GeneratedColumn<bool> get pulangTertunda => $composableBuilder(
    column: $table.pulangTertunda,
    builder: (column) => column,
  );

  GeneratedColumn<String> get kodeSync =>
      $composableBuilder(column: $table.kodeSync, builder: (column) => column);

  GeneratedColumn<String> get pesanSync =>
      $composableBuilder(column: $table.pesanSync, builder: (column) => column);
}

class $$AbsensiLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $AbsensiLokalTable,
          AbsensiLokalData,
          $$AbsensiLokalTableFilterComposer,
          $$AbsensiLokalTableOrderingComposer,
          $$AbsensiLokalTableAnnotationComposer,
          $$AbsensiLokalTableCreateCompanionBuilder,
          $$AbsensiLokalTableUpdateCompanionBuilder,
          (
            AbsensiLokalData,
            BaseReferences<_$AppDatabase, $AbsensiLokalTable, AbsensiLokalData>,
          ),
          AbsensiLokalData,
          PrefetchHooks Function()
        > {
  $$AbsensiLokalTableTableManager(_$AppDatabase db, $AbsensiLokalTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$AbsensiLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$AbsensiLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$AbsensiLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> jadwalId = const Value.absent(),
                Value<DateTime?> waktuMasuk = const Value.absent(),
                Value<DateTime?> waktuPulang = const Value.absent(),
                Value<DateTime?> waktuMasukPerangkat = const Value.absent(),
                Value<DateTime?> waktuPulangPerangkat = const Value.absent(),
                Value<String?> sumberMasuk = const Value.absent(),
                Value<String?> sumberPulang = const Value.absent(),
                Value<String?> status = const Value.absent(),
                Value<String?> catatan = const Value.absent(),
                Value<bool> masukTertunda = const Value.absent(),
                Value<bool> pulangTertunda = const Value.absent(),
                Value<String?> kodeSync = const Value.absent(),
                Value<String?> pesanSync = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => AbsensiLokalCompanion(
                id: id,
                jadwalId: jadwalId,
                waktuMasuk: waktuMasuk,
                waktuPulang: waktuPulang,
                waktuMasukPerangkat: waktuMasukPerangkat,
                waktuPulangPerangkat: waktuPulangPerangkat,
                sumberMasuk: sumberMasuk,
                sumberPulang: sumberPulang,
                status: status,
                catatan: catatan,
                masukTertunda: masukTertunda,
                pulangTertunda: pulangTertunda,
                kodeSync: kodeSync,
                pesanSync: pesanSync,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String jadwalId,
                Value<DateTime?> waktuMasuk = const Value.absent(),
                Value<DateTime?> waktuPulang = const Value.absent(),
                Value<DateTime?> waktuMasukPerangkat = const Value.absent(),
                Value<DateTime?> waktuPulangPerangkat = const Value.absent(),
                Value<String?> sumberMasuk = const Value.absent(),
                Value<String?> sumberPulang = const Value.absent(),
                Value<String?> status = const Value.absent(),
                Value<String?> catatan = const Value.absent(),
                Value<bool> masukTertunda = const Value.absent(),
                Value<bool> pulangTertunda = const Value.absent(),
                Value<String?> kodeSync = const Value.absent(),
                Value<String?> pesanSync = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => AbsensiLokalCompanion.insert(
                id: id,
                jadwalId: jadwalId,
                waktuMasuk: waktuMasuk,
                waktuPulang: waktuPulang,
                waktuMasukPerangkat: waktuMasukPerangkat,
                waktuPulangPerangkat: waktuPulangPerangkat,
                sumberMasuk: sumberMasuk,
                sumberPulang: sumberPulang,
                status: status,
                catatan: catatan,
                masukTertunda: masukTertunda,
                pulangTertunda: pulangTertunda,
                kodeSync: kodeSync,
                pesanSync: pesanSync,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$AbsensiLokalTable, AbsensiLokalData>(table),
                  BaseReferences<
                    _$AppDatabase,
                    $AbsensiLokalTable,
                    AbsensiLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$AbsensiLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $AbsensiLokalTable,
      AbsensiLokalData,
      $$AbsensiLokalTableFilterComposer,
      $$AbsensiLokalTableOrderingComposer,
      $$AbsensiLokalTableAnnotationComposer,
      $$AbsensiLokalTableCreateCompanionBuilder,
      $$AbsensiLokalTableUpdateCompanionBuilder,
      (
        AbsensiLokalData,
        BaseReferences<_$AppDatabase, $AbsensiLokalTable, AbsensiLokalData>,
      ),
      AbsensiLokalData,
      PrefetchHooks Function()
    >;
typedef $$PencatatanLokalTableCreateCompanionBuilder =
    PencatatanLokalCompanion Function({
      required String id,
      required String periodeId,
      required String rumahId,
      Value<String?> tugasId,
      required bool milikSaya,
      Value<int?> nominalTagihan,
      Value<int?> nominalDiterima,
      Value<String?> status,
      Value<String?> metodeInput,
      Value<String?> qrToken,
      Value<String?> catatan,
      Value<DateTime?> dicatatAtPerangkat,
      Value<int> versi,
      Value<String> statusData,
      Value<String?> alasanBatal,
      Value<String> statusSync,
      Value<String?> kodeSync,
      Value<String?> pesanSync,
      Value<bool> pernahTerkirim,
      Value<DateTime?> diubahLokalAt,
      Value<String?> petugasKode,
      Value<String?> petugasNama,
      Value<int> rowid,
    });
typedef $$PencatatanLokalTableUpdateCompanionBuilder =
    PencatatanLokalCompanion Function({
      Value<String> id,
      Value<String> periodeId,
      Value<String> rumahId,
      Value<String?> tugasId,
      Value<bool> milikSaya,
      Value<int?> nominalTagihan,
      Value<int?> nominalDiterima,
      Value<String?> status,
      Value<String?> metodeInput,
      Value<String?> qrToken,
      Value<String?> catatan,
      Value<DateTime?> dicatatAtPerangkat,
      Value<int> versi,
      Value<String> statusData,
      Value<String?> alasanBatal,
      Value<String> statusSync,
      Value<String?> kodeSync,
      Value<String?> pesanSync,
      Value<bool> pernahTerkirim,
      Value<DateTime?> diubahLokalAt,
      Value<String?> petugasKode,
      Value<String?> petugasNama,
      Value<int> rowid,
    });

class $$PencatatanLokalTableFilterComposer
    extends Composer<_$AppDatabase, $PencatatanLokalTable> {
  $$PencatatanLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get milikSaya => $composableBuilder(
    column: $table.milikSaya,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get nominalTagihan => $composableBuilder(
    column: $table.nominalTagihan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get nominalDiterima => $composableBuilder(
    column: $table.nominalDiterima,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get metodeInput => $composableBuilder(
    column: $table.metodeInput,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get qrToken => $composableBuilder(
    column: $table.qrToken,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get dicatatAtPerangkat => $composableBuilder(
    column: $table.dicatatAtPerangkat,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get versi => $composableBuilder(
    column: $table.versi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get statusData => $composableBuilder(
    column: $table.statusData,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get alasanBatal => $composableBuilder(
    column: $table.alasanBatal,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get statusSync => $composableBuilder(
    column: $table.statusSync,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get kodeSync => $composableBuilder(
    column: $table.kodeSync,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get pesanSync => $composableBuilder(
    column: $table.pesanSync,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get pernahTerkirim => $composableBuilder(
    column: $table.pernahTerkirim,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get diubahLokalAt => $composableBuilder(
    column: $table.diubahLokalAt,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get petugasKode => $composableBuilder(
    column: $table.petugasKode,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get petugasNama => $composableBuilder(
    column: $table.petugasNama,
    builder: (column) => ColumnFilters(column),
  );
}

class $$PencatatanLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $PencatatanLokalTable> {
  $$PencatatanLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get periodeId => $composableBuilder(
    column: $table.periodeId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get milikSaya => $composableBuilder(
    column: $table.milikSaya,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get nominalTagihan => $composableBuilder(
    column: $table.nominalTagihan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get nominalDiterima => $composableBuilder(
    column: $table.nominalDiterima,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get status => $composableBuilder(
    column: $table.status,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get metodeInput => $composableBuilder(
    column: $table.metodeInput,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get qrToken => $composableBuilder(
    column: $table.qrToken,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get catatan => $composableBuilder(
    column: $table.catatan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get dicatatAtPerangkat => $composableBuilder(
    column: $table.dicatatAtPerangkat,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get versi => $composableBuilder(
    column: $table.versi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get statusData => $composableBuilder(
    column: $table.statusData,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get alasanBatal => $composableBuilder(
    column: $table.alasanBatal,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get statusSync => $composableBuilder(
    column: $table.statusSync,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get kodeSync => $composableBuilder(
    column: $table.kodeSync,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get pesanSync => $composableBuilder(
    column: $table.pesanSync,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get pernahTerkirim => $composableBuilder(
    column: $table.pernahTerkirim,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get diubahLokalAt => $composableBuilder(
    column: $table.diubahLokalAt,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get petugasKode => $composableBuilder(
    column: $table.petugasKode,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get petugasNama => $composableBuilder(
    column: $table.petugasNama,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$PencatatanLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $PencatatanLokalTable> {
  $$PencatatanLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get periodeId =>
      $composableBuilder(column: $table.periodeId, builder: (column) => column);

  GeneratedColumn<String> get rumahId =>
      $composableBuilder(column: $table.rumahId, builder: (column) => column);

  GeneratedColumn<String> get tugasId =>
      $composableBuilder(column: $table.tugasId, builder: (column) => column);

  GeneratedColumn<bool> get milikSaya =>
      $composableBuilder(column: $table.milikSaya, builder: (column) => column);

  GeneratedColumn<int> get nominalTagihan => $composableBuilder(
    column: $table.nominalTagihan,
    builder: (column) => column,
  );

  GeneratedColumn<int> get nominalDiterima => $composableBuilder(
    column: $table.nominalDiterima,
    builder: (column) => column,
  );

  GeneratedColumn<String> get status =>
      $composableBuilder(column: $table.status, builder: (column) => column);

  GeneratedColumn<String> get metodeInput => $composableBuilder(
    column: $table.metodeInput,
    builder: (column) => column,
  );

  GeneratedColumn<String> get qrToken =>
      $composableBuilder(column: $table.qrToken, builder: (column) => column);

  GeneratedColumn<String> get catatan =>
      $composableBuilder(column: $table.catatan, builder: (column) => column);

  GeneratedColumn<DateTime> get dicatatAtPerangkat => $composableBuilder(
    column: $table.dicatatAtPerangkat,
    builder: (column) => column,
  );

  GeneratedColumn<int> get versi =>
      $composableBuilder(column: $table.versi, builder: (column) => column);

  GeneratedColumn<String> get statusData => $composableBuilder(
    column: $table.statusData,
    builder: (column) => column,
  );

  GeneratedColumn<String> get alasanBatal => $composableBuilder(
    column: $table.alasanBatal,
    builder: (column) => column,
  );

  GeneratedColumn<String> get statusSync => $composableBuilder(
    column: $table.statusSync,
    builder: (column) => column,
  );

  GeneratedColumn<String> get kodeSync =>
      $composableBuilder(column: $table.kodeSync, builder: (column) => column);

  GeneratedColumn<String> get pesanSync =>
      $composableBuilder(column: $table.pesanSync, builder: (column) => column);

  GeneratedColumn<bool> get pernahTerkirim => $composableBuilder(
    column: $table.pernahTerkirim,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get diubahLokalAt => $composableBuilder(
    column: $table.diubahLokalAt,
    builder: (column) => column,
  );

  GeneratedColumn<String> get petugasKode => $composableBuilder(
    column: $table.petugasKode,
    builder: (column) => column,
  );

  GeneratedColumn<String> get petugasNama => $composableBuilder(
    column: $table.petugasNama,
    builder: (column) => column,
  );
}

class $$PencatatanLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $PencatatanLokalTable,
          PencatatanLokalData,
          $$PencatatanLokalTableFilterComposer,
          $$PencatatanLokalTableOrderingComposer,
          $$PencatatanLokalTableAnnotationComposer,
          $$PencatatanLokalTableCreateCompanionBuilder,
          $$PencatatanLokalTableUpdateCompanionBuilder,
          (
            PencatatanLokalData,
            BaseReferences<
              _$AppDatabase,
              $PencatatanLokalTable,
              PencatatanLokalData
            >,
          ),
          PencatatanLokalData,
          PrefetchHooks Function()
        > {
  $$PencatatanLokalTableTableManager(
    _$AppDatabase db,
    $PencatatanLokalTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$PencatatanLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$PencatatanLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$PencatatanLokalTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> id = const Value.absent(),
                Value<String> periodeId = const Value.absent(),
                Value<String> rumahId = const Value.absent(),
                Value<String?> tugasId = const Value.absent(),
                Value<bool> milikSaya = const Value.absent(),
                Value<int?> nominalTagihan = const Value.absent(),
                Value<int?> nominalDiterima = const Value.absent(),
                Value<String?> status = const Value.absent(),
                Value<String?> metodeInput = const Value.absent(),
                Value<String?> qrToken = const Value.absent(),
                Value<String?> catatan = const Value.absent(),
                Value<DateTime?> dicatatAtPerangkat = const Value.absent(),
                Value<int> versi = const Value.absent(),
                Value<String> statusData = const Value.absent(),
                Value<String?> alasanBatal = const Value.absent(),
                Value<String> statusSync = const Value.absent(),
                Value<String?> kodeSync = const Value.absent(),
                Value<String?> pesanSync = const Value.absent(),
                Value<bool> pernahTerkirim = const Value.absent(),
                Value<DateTime?> diubahLokalAt = const Value.absent(),
                Value<String?> petugasKode = const Value.absent(),
                Value<String?> petugasNama = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PencatatanLokalCompanion(
                id: id,
                periodeId: periodeId,
                rumahId: rumahId,
                tugasId: tugasId,
                milikSaya: milikSaya,
                nominalTagihan: nominalTagihan,
                nominalDiterima: nominalDiterima,
                status: status,
                metodeInput: metodeInput,
                qrToken: qrToken,
                catatan: catatan,
                dicatatAtPerangkat: dicatatAtPerangkat,
                versi: versi,
                statusData: statusData,
                alasanBatal: alasanBatal,
                statusSync: statusSync,
                kodeSync: kodeSync,
                pesanSync: pesanSync,
                pernahTerkirim: pernahTerkirim,
                diubahLokalAt: diubahLokalAt,
                petugasKode: petugasKode,
                petugasNama: petugasNama,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String id,
                required String periodeId,
                required String rumahId,
                Value<String?> tugasId = const Value.absent(),
                required bool milikSaya,
                Value<int?> nominalTagihan = const Value.absent(),
                Value<int?> nominalDiterima = const Value.absent(),
                Value<String?> status = const Value.absent(),
                Value<String?> metodeInput = const Value.absent(),
                Value<String?> qrToken = const Value.absent(),
                Value<String?> catatan = const Value.absent(),
                Value<DateTime?> dicatatAtPerangkat = const Value.absent(),
                Value<int> versi = const Value.absent(),
                Value<String> statusData = const Value.absent(),
                Value<String?> alasanBatal = const Value.absent(),
                Value<String> statusSync = const Value.absent(),
                Value<String?> kodeSync = const Value.absent(),
                Value<String?> pesanSync = const Value.absent(),
                Value<bool> pernahTerkirim = const Value.absent(),
                Value<DateTime?> diubahLokalAt = const Value.absent(),
                Value<String?> petugasKode = const Value.absent(),
                Value<String?> petugasNama = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => PencatatanLokalCompanion.insert(
                id: id,
                periodeId: periodeId,
                rumahId: rumahId,
                tugasId: tugasId,
                milikSaya: milikSaya,
                nominalTagihan: nominalTagihan,
                nominalDiterima: nominalDiterima,
                status: status,
                metodeInput: metodeInput,
                qrToken: qrToken,
                catatan: catatan,
                dicatatAtPerangkat: dicatatAtPerangkat,
                versi: versi,
                statusData: statusData,
                alasanBatal: alasanBatal,
                statusSync: statusSync,
                kodeSync: kodeSync,
                pesanSync: pesanSync,
                pernahTerkirim: pernahTerkirim,
                diubahLokalAt: diubahLokalAt,
                petugasKode: petugasKode,
                petugasNama: petugasNama,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$PencatatanLokalTable, PencatatanLokalData>(
                    table,
                  ),
                  BaseReferences<
                    _$AppDatabase,
                    $PencatatanLokalTable,
                    PencatatanLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$PencatatanLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $PencatatanLokalTable,
      PencatatanLokalData,
      $$PencatatanLokalTableFilterComposer,
      $$PencatatanLokalTableOrderingComposer,
      $$PencatatanLokalTableAnnotationComposer,
      $$PencatatanLokalTableCreateCompanionBuilder,
      $$PencatatanLokalTableUpdateCompanionBuilder,
      (
        PencatatanLokalData,
        BaseReferences<
          _$AppDatabase,
          $PencatatanLokalTable,
          PencatatanLokalData
        >,
      ),
      PencatatanLokalData,
      PrefetchHooks Function()
    >;
typedef $$OutboxTableCreateCompanionBuilder = OutboxCompanion Function({
  Value<int> id,
  required String jenis,
  required String entitasId,
  Value<int> versi,
  Value<String?> tugasId,
  Value<String?> jadwalId,
  required String payload,
  Value<int> percobaan,
  Value<String?> errorTerakhir,
  Value<DateTime?> cobaLagiSetelah,
  required DateTime dibuatAt,
});
typedef $$OutboxTableUpdateCompanionBuilder = OutboxCompanion Function({
  Value<int> id,
  Value<String> jenis,
  Value<String> entitasId,
  Value<int> versi,
  Value<String?> tugasId,
  Value<String?> jadwalId,
  Value<String> payload,
  Value<int> percobaan,
  Value<String?> errorTerakhir,
  Value<DateTime?> cobaLagiSetelah,
  Value<DateTime> dibuatAt,
});

class $$OutboxTableFilterComposer
    extends Composer<_$AppDatabase, $OutboxTable> {
  $$OutboxTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<int> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jenis => $composableBuilder(
    column: $table.jenis,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get entitasId => $composableBuilder(
    column: $table.entitasId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get versi => $composableBuilder(
    column: $table.versi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get payload => $composableBuilder(
    column: $table.payload,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get percobaan => $composableBuilder(
    column: $table.percobaan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get errorTerakhir => $composableBuilder(
    column: $table.errorTerakhir,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get cobaLagiSetelah => $composableBuilder(
    column: $table.cobaLagiSetelah,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get dibuatAt => $composableBuilder(
    column: $table.dibuatAt,
    builder: (column) => ColumnFilters(column),
  );
}

class $$OutboxTableOrderingComposer
    extends Composer<_$AppDatabase, $OutboxTable> {
  $$OutboxTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<int> get id => $composableBuilder(
    column: $table.id,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jenis => $composableBuilder(
    column: $table.jenis,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get entitasId => $composableBuilder(
    column: $table.entitasId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get versi => $composableBuilder(
    column: $table.versi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get jadwalId => $composableBuilder(
    column: $table.jadwalId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get payload => $composableBuilder(
    column: $table.payload,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get percobaan => $composableBuilder(
    column: $table.percobaan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get errorTerakhir => $composableBuilder(
    column: $table.errorTerakhir,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get cobaLagiSetelah => $composableBuilder(
    column: $table.cobaLagiSetelah,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get dibuatAt => $composableBuilder(
    column: $table.dibuatAt,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$OutboxTableAnnotationComposer
    extends Composer<_$AppDatabase, $OutboxTable> {
  $$OutboxTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<int> get id =>
      $composableBuilder(column: $table.id, builder: (column) => column);

  GeneratedColumn<String> get jenis =>
      $composableBuilder(column: $table.jenis, builder: (column) => column);

  GeneratedColumn<String> get entitasId =>
      $composableBuilder(column: $table.entitasId, builder: (column) => column);

  GeneratedColumn<int> get versi =>
      $composableBuilder(column: $table.versi, builder: (column) => column);

  GeneratedColumn<String> get tugasId =>
      $composableBuilder(column: $table.tugasId, builder: (column) => column);

  GeneratedColumn<String> get jadwalId =>
      $composableBuilder(column: $table.jadwalId, builder: (column) => column);

  GeneratedColumn<String> get payload =>
      $composableBuilder(column: $table.payload, builder: (column) => column);

  GeneratedColumn<int> get percobaan =>
      $composableBuilder(column: $table.percobaan, builder: (column) => column);

  GeneratedColumn<String> get errorTerakhir => $composableBuilder(
    column: $table.errorTerakhir,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get cobaLagiSetelah => $composableBuilder(
    column: $table.cobaLagiSetelah,
    builder: (column) => column,
  );

  GeneratedColumn<DateTime> get dibuatAt =>
      $composableBuilder(column: $table.dibuatAt, builder: (column) => column);
}

class $$OutboxTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $OutboxTable,
          OutboxData,
          $$OutboxTableFilterComposer,
          $$OutboxTableOrderingComposer,
          $$OutboxTableAnnotationComposer,
          $$OutboxTableCreateCompanionBuilder,
          $$OutboxTableUpdateCompanionBuilder,
          (OutboxData, BaseReferences<_$AppDatabase, $OutboxTable, OutboxData>),
          OutboxData,
          PrefetchHooks Function()
        > {
  $$OutboxTableTableManager(_$AppDatabase db, $OutboxTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$OutboxTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$OutboxTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$OutboxTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<int> id = const Value.absent(),
                Value<String> jenis = const Value.absent(),
                Value<String> entitasId = const Value.absent(),
                Value<int> versi = const Value.absent(),
                Value<String?> tugasId = const Value.absent(),
                Value<String?> jadwalId = const Value.absent(),
                Value<String> payload = const Value.absent(),
                Value<int> percobaan = const Value.absent(),
                Value<String?> errorTerakhir = const Value.absent(),
                Value<DateTime?> cobaLagiSetelah = const Value.absent(),
                Value<DateTime> dibuatAt = const Value.absent(),
              }) => OutboxCompanion(
                id: id,
                jenis: jenis,
                entitasId: entitasId,
                versi: versi,
                tugasId: tugasId,
                jadwalId: jadwalId,
                payload: payload,
                percobaan: percobaan,
                errorTerakhir: errorTerakhir,
                cobaLagiSetelah: cobaLagiSetelah,
                dibuatAt: dibuatAt,
              ),
          createCompanionCallback:
              ({
                Value<int> id = const Value.absent(),
                required String jenis,
                required String entitasId,
                Value<int> versi = const Value.absent(),
                Value<String?> tugasId = const Value.absent(),
                Value<String?> jadwalId = const Value.absent(),
                required String payload,
                Value<int> percobaan = const Value.absent(),
                Value<String?> errorTerakhir = const Value.absent(),
                Value<DateTime?> cobaLagiSetelah = const Value.absent(),
                required DateTime dibuatAt,
              }) => OutboxCompanion.insert(
                id: id,
                jenis: jenis,
                entitasId: entitasId,
                versi: versi,
                tugasId: tugasId,
                jadwalId: jadwalId,
                payload: payload,
                percobaan: percobaan,
                errorTerakhir: errorTerakhir,
                cobaLagiSetelah: cobaLagiSetelah,
                dibuatAt: dibuatAt,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$OutboxTable, OutboxData>(table),
                  BaseReferences<_$AppDatabase, $OutboxTable, OutboxData>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$OutboxTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $OutboxTable,
      OutboxData,
      $$OutboxTableFilterComposer,
      $$OutboxTableOrderingComposer,
      $$OutboxTableAnnotationComposer,
      $$OutboxTableCreateCompanionBuilder,
      $$OutboxTableUpdateCompanionBuilder,
      (OutboxData, BaseReferences<_$AppDatabase, $OutboxTable, OutboxData>),
      OutboxData,
      PrefetchHooks Function()
    >;
typedef $$ReguCacheTableCreateCompanionBuilder = ReguCacheCompanion Function({
  required String tugasId,
  required String isi,
  required DateTime diambilAt,
  Value<int> rowid,
});
typedef $$ReguCacheTableUpdateCompanionBuilder = ReguCacheCompanion Function({
  Value<String> tugasId,
  Value<String> isi,
  Value<DateTime> diambilAt,
  Value<int> rowid,
});

class $$ReguCacheTableFilterComposer
    extends Composer<_$AppDatabase, $ReguCacheTable> {
  $$ReguCacheTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get isi => $composableBuilder(
    column: $table.isi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<DateTime> get diambilAt => $composableBuilder(
    column: $table.diambilAt,
    builder: (column) => ColumnFilters(column),
  );
}

class $$ReguCacheTableOrderingComposer
    extends Composer<_$AppDatabase, $ReguCacheTable> {
  $$ReguCacheTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get tugasId => $composableBuilder(
    column: $table.tugasId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get isi => $composableBuilder(
    column: $table.isi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<DateTime> get diambilAt => $composableBuilder(
    column: $table.diambilAt,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$ReguCacheTableAnnotationComposer
    extends Composer<_$AppDatabase, $ReguCacheTable> {
  $$ReguCacheTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get tugasId =>
      $composableBuilder(column: $table.tugasId, builder: (column) => column);

  GeneratedColumn<String> get isi =>
      $composableBuilder(column: $table.isi, builder: (column) => column);

  GeneratedColumn<DateTime> get diambilAt =>
      $composableBuilder(column: $table.diambilAt, builder: (column) => column);
}

class $$ReguCacheTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $ReguCacheTable,
          ReguCacheData,
          $$ReguCacheTableFilterComposer,
          $$ReguCacheTableOrderingComposer,
          $$ReguCacheTableAnnotationComposer,
          $$ReguCacheTableCreateCompanionBuilder,
          $$ReguCacheTableUpdateCompanionBuilder,
          (
            ReguCacheData,
            BaseReferences<_$AppDatabase, $ReguCacheTable, ReguCacheData>,
          ),
          ReguCacheData,
          PrefetchHooks Function()
        > {
  $$ReguCacheTableTableManager(_$AppDatabase db, $ReguCacheTable table)
    : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$ReguCacheTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$ReguCacheTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$ReguCacheTableAnnotationComposer($db: db, $table: table),
          updateCompanionCallback:
              ({
                Value<String> tugasId = const Value.absent(),
                Value<String> isi = const Value.absent(),
                Value<DateTime> diambilAt = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => ReguCacheCompanion(
                tugasId: tugasId,
                isi: isi,
                diambilAt: diambilAt,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String tugasId,
                required String isi,
                required DateTime diambilAt,
                Value<int> rowid = const Value.absent(),
              }) => ReguCacheCompanion.insert(
                tugasId: tugasId,
                isi: isi,
                diambilAt: diambilAt,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$ReguCacheTable, ReguCacheData>(table),
                  BaseReferences<_$AppDatabase, $ReguCacheTable, ReguCacheData>(
                    db,
                    table,
                    e,
                  ),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$ReguCacheTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $ReguCacheTable,
      ReguCacheData,
      $$ReguCacheTableFilterComposer,
      $$ReguCacheTableOrderingComposer,
      $$ReguCacheTableAnnotationComposer,
      $$ReguCacheTableCreateCompanionBuilder,
      $$ReguCacheTableUpdateCompanionBuilder,
      (
        ReguCacheData,
        BaseReferences<_$AppDatabase, $ReguCacheTable, ReguCacheData>,
      ),
      ReguCacheData,
      PrefetchHooks Function()
    >;
typedef $$LunasBulananLokalTableCreateCompanionBuilder =
    LunasBulananLokalCompanion Function({
      required String rumahId,
      required String bulan,
      required int target,
      required int saldoAwal,
      required int terbayarBulanIni,
      required int total,
      required bool lunas,
      required bool terverifikasi,
      required int saldoBulanDepan,
      Value<int> rowid,
    });
typedef $$LunasBulananLokalTableUpdateCompanionBuilder =
    LunasBulananLokalCompanion Function({
      Value<String> rumahId,
      Value<String> bulan,
      Value<int> target,
      Value<int> saldoAwal,
      Value<int> terbayarBulanIni,
      Value<int> total,
      Value<bool> lunas,
      Value<bool> terverifikasi,
      Value<int> saldoBulanDepan,
      Value<int> rowid,
    });

class $$LunasBulananLokalTableFilterComposer
    extends Composer<_$AppDatabase, $LunasBulananLokalTable> {
  $$LunasBulananLokalTableFilterComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnFilters<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<String> get bulan => $composableBuilder(
    column: $table.bulan,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get target => $composableBuilder(
    column: $table.target,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get saldoAwal => $composableBuilder(
    column: $table.saldoAwal,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get terbayarBulanIni => $composableBuilder(
    column: $table.terbayarBulanIni,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get total => $composableBuilder(
    column: $table.total,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get lunas => $composableBuilder(
    column: $table.lunas,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<bool> get terverifikasi => $composableBuilder(
    column: $table.terverifikasi,
    builder: (column) => ColumnFilters(column),
  );

  ColumnFilters<int> get saldoBulanDepan => $composableBuilder(
    column: $table.saldoBulanDepan,
    builder: (column) => ColumnFilters(column),
  );
}

class $$LunasBulananLokalTableOrderingComposer
    extends Composer<_$AppDatabase, $LunasBulananLokalTable> {
  $$LunasBulananLokalTableOrderingComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  ColumnOrderings<String> get rumahId => $composableBuilder(
    column: $table.rumahId,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<String> get bulan => $composableBuilder(
    column: $table.bulan,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get target => $composableBuilder(
    column: $table.target,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get saldoAwal => $composableBuilder(
    column: $table.saldoAwal,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get terbayarBulanIni => $composableBuilder(
    column: $table.terbayarBulanIni,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get total => $composableBuilder(
    column: $table.total,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get lunas => $composableBuilder(
    column: $table.lunas,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<bool> get terverifikasi => $composableBuilder(
    column: $table.terverifikasi,
    builder: (column) => ColumnOrderings(column),
  );

  ColumnOrderings<int> get saldoBulanDepan => $composableBuilder(
    column: $table.saldoBulanDepan,
    builder: (column) => ColumnOrderings(column),
  );
}

class $$LunasBulananLokalTableAnnotationComposer
    extends Composer<_$AppDatabase, $LunasBulananLokalTable> {
  $$LunasBulananLokalTableAnnotationComposer({
    required super.$db,
    required super.$table,
    super.joinBuilder,
    super.$addJoinBuilderToRootComposer,
    super.$removeJoinBuilderFromRootComposer,
  });
  GeneratedColumn<String> get rumahId =>
      $composableBuilder(column: $table.rumahId, builder: (column) => column);

  GeneratedColumn<String> get bulan =>
      $composableBuilder(column: $table.bulan, builder: (column) => column);

  GeneratedColumn<int> get target =>
      $composableBuilder(column: $table.target, builder: (column) => column);

  GeneratedColumn<int> get saldoAwal =>
      $composableBuilder(column: $table.saldoAwal, builder: (column) => column);

  GeneratedColumn<int> get terbayarBulanIni => $composableBuilder(
    column: $table.terbayarBulanIni,
    builder: (column) => column,
  );

  GeneratedColumn<int> get total =>
      $composableBuilder(column: $table.total, builder: (column) => column);

  GeneratedColumn<bool> get lunas =>
      $composableBuilder(column: $table.lunas, builder: (column) => column);

  GeneratedColumn<bool> get terverifikasi => $composableBuilder(
    column: $table.terverifikasi,
    builder: (column) => column,
  );

  GeneratedColumn<int> get saldoBulanDepan => $composableBuilder(
    column: $table.saldoBulanDepan,
    builder: (column) => column,
  );
}

class $$LunasBulananLokalTableTableManager
    extends
        RootTableManager<
          _$AppDatabase,
          $LunasBulananLokalTable,
          LunasBulananLokalData,
          $$LunasBulananLokalTableFilterComposer,
          $$LunasBulananLokalTableOrderingComposer,
          $$LunasBulananLokalTableAnnotationComposer,
          $$LunasBulananLokalTableCreateCompanionBuilder,
          $$LunasBulananLokalTableUpdateCompanionBuilder,
          (
            LunasBulananLokalData,
            BaseReferences<
              _$AppDatabase,
              $LunasBulananLokalTable,
              LunasBulananLokalData
            >,
          ),
          LunasBulananLokalData,
          PrefetchHooks Function()
        > {
  $$LunasBulananLokalTableTableManager(
    _$AppDatabase db,
    $LunasBulananLokalTable table,
  ) : super(
        TableManagerState(
          db: db,
          table: table,
          createFilteringComposer: () =>
              $$LunasBulananLokalTableFilterComposer($db: db, $table: table),
          createOrderingComposer: () =>
              $$LunasBulananLokalTableOrderingComposer($db: db, $table: table),
          createComputedFieldComposer: () =>
              $$LunasBulananLokalTableAnnotationComposer(
                $db: db,
                $table: table,
              ),
          updateCompanionCallback:
              ({
                Value<String> rumahId = const Value.absent(),
                Value<String> bulan = const Value.absent(),
                Value<int> target = const Value.absent(),
                Value<int> saldoAwal = const Value.absent(),
                Value<int> terbayarBulanIni = const Value.absent(),
                Value<int> total = const Value.absent(),
                Value<bool> lunas = const Value.absent(),
                Value<bool> terverifikasi = const Value.absent(),
                Value<int> saldoBulanDepan = const Value.absent(),
                Value<int> rowid = const Value.absent(),
              }) => LunasBulananLokalCompanion(
                rumahId: rumahId,
                bulan: bulan,
                target: target,
                saldoAwal: saldoAwal,
                terbayarBulanIni: terbayarBulanIni,
                total: total,
                lunas: lunas,
                terverifikasi: terverifikasi,
                saldoBulanDepan: saldoBulanDepan,
                rowid: rowid,
              ),
          createCompanionCallback:
              ({
                required String rumahId,
                required String bulan,
                required int target,
                required int saldoAwal,
                required int terbayarBulanIni,
                required int total,
                required bool lunas,
                required bool terverifikasi,
                required int saldoBulanDepan,
                Value<int> rowid = const Value.absent(),
              }) => LunasBulananLokalCompanion.insert(
                rumahId: rumahId,
                bulan: bulan,
                target: target,
                saldoAwal: saldoAwal,
                terbayarBulanIni: terbayarBulanIni,
                total: total,
                lunas: lunas,
                terverifikasi: terverifikasi,
                saldoBulanDepan: saldoBulanDepan,
                rowid: rowid,
              ),
          withReferenceMapper: (p0) => p0
              .map(
                (e) => (
                  e.readTable<$LunasBulananLokalTable, LunasBulananLokalData>(
                    table,
                  ),
                  BaseReferences<
                    _$AppDatabase,
                    $LunasBulananLokalTable,
                    LunasBulananLokalData
                  >(db, table, e),
                ),
              )
              .toList(),
          prefetchHooksCallback: null,
        ),
      );
}

typedef $$LunasBulananLokalTableProcessedTableManager =
    ProcessedTableManager<
      _$AppDatabase,
      $LunasBulananLokalTable,
      LunasBulananLokalData,
      $$LunasBulananLokalTableFilterComposer,
      $$LunasBulananLokalTableOrderingComposer,
      $$LunasBulananLokalTableAnnotationComposer,
      $$LunasBulananLokalTableCreateCompanionBuilder,
      $$LunasBulananLokalTableUpdateCompanionBuilder,
      (
        LunasBulananLokalData,
        BaseReferences<
          _$AppDatabase,
          $LunasBulananLokalTable,
          LunasBulananLokalData
        >,
      ),
      LunasBulananLokalData,
      PrefetchHooks Function()
    >;

class $AppDatabaseManager {
  final _$AppDatabase _db;
  $AppDatabaseManager(this._db);
  $$MetaSyncTableTableManager get metaSync =>
      $$MetaSyncTableTableManager(_db, _db.metaSync);
  $$ZonaLokalTableTableManager get zonaLokal =>
      $$ZonaLokalTableTableManager(_db, _db.zonaLokal);
  $$RumahLokalTableTableManager get rumahLokal =>
      $$RumahLokalTableTableManager(_db, _db.rumahLokal);
  $$QrLokalTableTableManager get qrLokal =>
      $$QrLokalTableTableManager(_db, _db.qrLokal);
  $$PeriodeLokalTableTableManager get periodeLokal =>
      $$PeriodeLokalTableTableManager(_db, _db.periodeLokal);
  $$JadwalLokalTableTableManager get jadwalLokal =>
      $$JadwalLokalTableTableManager(_db, _db.jadwalLokal);
  $$TugasLokalTableTableManager get tugasLokal =>
      $$TugasLokalTableTableManager(_db, _db.tugasLokal);
  $$AbsensiLokalTableTableManager get absensiLokal =>
      $$AbsensiLokalTableTableManager(_db, _db.absensiLokal);
  $$PencatatanLokalTableTableManager get pencatatanLokal =>
      $$PencatatanLokalTableTableManager(_db, _db.pencatatanLokal);
  $$OutboxTableTableManager get outbox =>
      $$OutboxTableTableManager(_db, _db.outbox);
  $$ReguCacheTableTableManager get reguCache =>
      $$ReguCacheTableTableManager(_db, _db.reguCache);
  $$LunasBulananLokalTableTableManager get lunasBulananLokal =>
      $$LunasBulananLokalTableTableManager(_db, _db.lunasBulananLokal);
}
